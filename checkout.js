// checkout.js
// Finaliza o pedido: valida formulário, pega itens do carrinho, calcula total (incl. cupom),
// salva em localStorage em "pedidos" e redireciona para pedido-confirmado.html

(function () {
  function formatBRL(v) {
    return 'R$ ' + Number(v).toFixed(2).replace('.', ',');
  }

  function validarCPF(cpfRaw) {
    if (!cpfRaw) return false;
    const cpf = cpfRaw.replace(/\D/g, '');
    if (cpf.length !== 11) return false;
    if (/^(\d)\1+$/.test(cpf)) return false;

    let sum = 0, rest;
    for (let i = 1; i <= 9; i++) sum += parseInt(cpf.substring(i - 1, i)) * (11 - i);
    rest = (sum * 10) % 11;
    if ((rest === 10) || (rest === 11)) rest = 0;
    if (rest !== parseInt(cpf.substring(9, 10))) return false;

    sum = 0;
    for (let i = 1; i <= 10; i++) sum += parseInt(cpf.substring(i - 1, i)) * (12 - i);
    rest = (sum * 10) % 11;
    if ((rest === 10) || (rest === 11)) rest = 0;
    if (rest !== parseInt(cpf.substring(10, 11))) return false;

    return true;
  }

  function getCart() {
    try {
      return JSON.parse(localStorage.getItem('carrinho')) || [];
    } catch (e) {
      return [];
    }
  }

  function getTotals() {
    return window.getCartTotals ? window.getCartTotals() : { subtotal: 0, discount: 0, total: 0 };
  }

  function renderSummary() {
    const orderItems = document.getElementById('order-items');
    const orderTotalEl = document.getElementById('order-total');
    if (!orderItems || !orderTotalEl) return;
    const cart = getCart();
    orderItems.innerHTML = '';
    if (!cart || cart.length === 0) {
      orderItems.innerHTML = '<p style="color:#bbb">Carrinho vazio.</p>';
      orderTotalEl.textContent = formatBRL(0);
      return;
    }
    cart.forEach(item => {
      const sub = (Number(item.preco) || 0) * (Number(item.quantidade) || 1);
      const div = document.createElement('div');
      div.style.marginBottom = '8px';
      div.textContent = `${item.quantidade}x ${item.nome} — ${formatBRL(Number(item.preco))} = ${formatBRL(sub)}`;
      orderItems.appendChild(div);
    });
    const totals = getTotals();
    orderTotalEl.textContent = formatBRL(totals.total || 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderSummary();

    const form = document.getElementById('checkout-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const nome = (document.getElementById('nome') || {}).value || '';
      const cpf = (document.getElementById('cpf') || {}).value || '';
      const cep = (document.getElementById('cep') || {}).value || '';
      const rua = (document.getElementById('rua') || {}).value || '';
      const metodo = (document.getElementById('metodo') || {}).value || 'pix';

      if (!nome.trim()) { alert('Preencha o nome.'); return; }
      if (!validarCPF(cpf)) { alert('CPF inválido.'); return; }
      if (!cep.replace(/\D/g, '').length === 8) { /* continue anyway */ }
      if (!rua.trim()) { alert('Preencha o endereço.'); return; }

      const cart = getCart();
      if (!cart || cart.length === 0) { alert('Carrinho vazio.'); return; }

      const totals = getTotals();

      const pedido = {
        id: 'PED' + Date.now(),
        criadoEm: new Date().toISOString(),
        cliente: { nome, cpf, cep, rua },
        itens: cart,
        subtotal: totals.subtotal || 0,
        discount: totals.discount || 0,
        total: totals.total || 0,
        metodoPagamento: metodo
      };

      // salva pedido
      const pedidos = JSON.parse(localStorage.getItem('pedidos') || '[]');
      pedidos.push(pedido);
      localStorage.setItem('pedidos', JSON.stringify(pedidos));
      localStorage.setItem('lastOrderId', pedido.id);

      // limpa carrinho e coupon
      localStorage.removeItem('carrinho');
      localStorage.removeItem('carrinho_coupon');

      // atualiza header
      window.atualizarHeader && window.atualizarHeader();

      // redireciona
      window.location.href = 'pedido-confirmado.html';
    });
  });
})();
