
const token = sessionStorage.getItem('gymToken');

const catalogEl = document.querySelector('#product-list');
const jenisEl = document.querySelector('#jenis');
const produkEl = document.querySelector('#produk');
const jumlahEl = document.querySelector('#jumlah');
const pesanEl = document.querySelector('#pesan');
const proofForm = document.querySelector('#proof-form');

let catalog = {
  paket: [],
  merchandise: []
};

let activeTransaction = null;

if (!token) {
  window.location.replace('/');
}

async function api(url, options = {}) {
  return fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
}

function rupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(value);
}

function getProductImage(item) {
  const name = String(item.nama || '').toLowerCase();

  if (name.includes('whey') || name.includes('protein')) {
    return '/Images/whey.jpg';
  }

  if (name.includes('botol')) {
    return '/Images/shaker.jpg';
  }

  if (name.includes('tas') || name.includes('bag')) {
    return '/Images/tas-gym.jpg';
  }

  if (name.includes('kaos') || name.includes('baju')) {
    return '/Images/kaos-gym.jpg';
  }

  if (name.includes('handuk') || name.includes('towel')) {
    return '/Images/handuk.jpg';
  }

  if (
    name.includes('membership') ||
    name.includes('harian') ||
    name.includes('mingguan') ||
    name.includes('bulanan') ||
    name.includes('triwulan') ||
    name.includes('tahunan')
  ) {
    return '/Images/gym-gacor-bg.jpg';
  }

  return '/Images/gym-gacor-dashboard.jpg';
}

function getProductLabel(item, type) {
  const name = String(item.nama || '').toLowerCase();

  if (
    name.includes('whey') ||
    name.includes('protein') ||
    name.includes('supplement')
  ) {
    return 'SUPPLEMENT';
  }

  return type;
}

function createProductCard(item, type) {
  const card = document.createElement('article');
  card.className = 'product';

  const imageBox = document.createElement('div');
  imageBox.className = 'product-img';

  const image = document.createElement('img');
  image.src = getProductImage(item);
  image.alt = item.nama || 'Produk GYM GACOR';
  image.loading = 'lazy';

  const fallback = document.createElement('span');
  fallback.className = 'fallback';
  fallback.textContent = 'GYM GACOR';

  image.addEventListener('error', () => {
    image.remove();
    imageBox.replaceChildren(fallback);
  });

  imageBox.appendChild(image);

  const info = document.createElement('div');
  info.className = 'product-info';

  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = getProductLabel(item, type);

  const name = document.createElement('h3');
  name.textContent = item.nama;

  const price = document.createElement('div');
  price.className = 'price';
  price.textContent = rupiah(item.harga);

  const detail = document.createElement('small');
  detail.className = 'detail';

  if (type === 'PAKET GYM') {
    detail.textContent = item.durasi
      ? `${item.durasi} hari membership`
      : 'Paket membership gym';
  } else {
    detail.textContent = item.stok !== undefined
      ? `Stok tersedia: ${item.stok}`
      : 'Perlengkapan latihan GYM GACOR';
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pick';
  button.textContent = 'Pilih produk';

  button.addEventListener('click', () => {
    const jenis = type === 'PAKET GYM'
      ? 'PAKET_GYM'
      : 'MERCHANDISE';

    jenisEl.value = jenis;
    updateProducts();

    produkEl.value = String(item.id);

    document.querySelectorAll('.pick').forEach(btn => {
      btn.classList.remove('selected');
      btn.textContent = 'Pilih produk';
    });

    button.classList.add('selected');
    button.textContent = 'Produk dipilih';

    document.querySelector('#checkout').scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
  });

  info.append(tag, name, price, detail, button);
  card.append(imageBox, info);

  return card;
}

async function loadCatalog() {
  catalogEl.textContent = 'Memuat katalog...';

  const response = await fetch('/api/shop/catalog');
  const result = await response.json();

  if (!response.ok) {
    throw new Error(
      result.message || 'Katalog tidak dapat dimuat.'
    );
  }

  catalog = {
    paket: Array.isArray(result.paket) ? result.paket : [],
    merchandise: Array.isArray(result.merchandise)
      ? result.merchandise
      : []
  };

  catalogEl.replaceChildren();

  const products = [
    ...catalog.paket.map(item => ({
      ...item,
      _type: 'PAKET GYM'
    })),
    ...catalog.merchandise.map(item => ({
      ...item,
      _type: 'MERCHANDISE'
    }))
  ];

  if (!products.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'Belum ada produk di katalog.';
    catalogEl.appendChild(empty);
    return;
  }

  products.forEach(item => {
    catalogEl.appendChild(
      createProductCard(item, item._type)
    );
  });

  updateProducts();
}

function updateProducts() {
  const items = jenisEl.value === 'PAKET_GYM'
    ? catalog.paket
    : catalog.merchandise;

  produkEl.replaceChildren();

  if (!items.length) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = 'Belum ada produk';
    produkEl.appendChild(option);
  }

  items.forEach(item => {
    const option = document.createElement('option');

    option.value = item.id;
    option.textContent =
      `${item.nama} — ${rupiah(item.harga)}`;

    produkEl.appendChild(option);
  });

  jumlahEl.disabled = jenisEl.value === 'PAKET_GYM';

  if (jumlahEl.disabled) {
    jumlahEl.value = 1;
  }
}

jenisEl.addEventListener('change', updateProducts);

// CHECKOUT TRANSAKSI
document.querySelector('#checkout-form')
  .addEventListener('submit', async event => {
    event.preventDefault();

    pesanEl.textContent = 'Membuat transaksi...';

    try {
      if (!produkEl.value) {
        throw new Error('Silakan pilih produk terlebih dahulu.');
      }

      const response = await api('/api/shop/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          jenis_item: jenisEl.value,
          referensi_id: Number(produkEl.value),
          quantity: Number(jumlahEl.value),
          metode_pembayaran:
            document.querySelector('#metode').value
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || 'Checkout gagal.'
        );
      }

      activeTransaction = result.transaksi_id;
      proofForm.hidden = false;

      const instruksi = document.querySelector('#instruksi');

      if (result.metode_pembayaran === 'TRANSFER') {
        instruksi.textContent =
          'Silakan transfer ke rekening resmi gym yang diberikan admin. Unggah bukti setelah transfer dilakukan.';
      } else {
        instruksi.textContent =
          'Silakan bayar menggunakan QRIS resmi gym yang diberikan admin. Unggah bukti setelah pembayaran dilakukan.';
      }

      pesanEl.textContent =
        `Transaksi ${result.kode_transaksi} berhasil dibuat. Total: ${rupiah(result.total)}.`;

      proofForm.scrollIntoView({
        behavior: 'smooth',
        block: 'center'
      });

      await loadHistory();

    } catch (error) {
      pesanEl.textContent = error.message;
    }
  });

// UPLOAD BUKTI PEMBAYARAN
proofForm.addEventListener('submit', async event => {
  event.preventDefault();

  if (!activeTransaction) {
    pesanEl.textContent = 'Transaksi tidak ditemukan.';
    return;
  }

  const file = document.querySelector('#bukti').files[0];

  if (!file) {
    pesanEl.textContent =
      'Pilih bukti pembayaran terlebih dahulu.';
    return;
  }

  if (file.size > 3 * 1024 * 1024) {
    pesanEl.textContent =
      'Ukuran gambar maksimal 3 MB.';
    return;
  }

  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
  ) {
    pesanEl.textContent =
      'Format gambar harus JPG, PNG, atau WEBP.';
    return;
  }

  const data = new FormData();
  data.append('bukti', file);

  try {
    pesanEl.textContent =
      'Mengunggah bukti pembayaran...';

    const response = await api(
      `/api/shop/${activeTransaction}/proof`,
      {
        method: 'POST',
        body: data
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.message || 'Upload gagal.'
      );
    }

    pesanEl.textContent =
      result.message || 'Bukti pembayaran berhasil dikirim.';

    proofForm.reset();
    proofForm.hidden = true;
    activeTransaction = null;

    await loadHistory();

  } catch (error) {
    pesanEl.textContent = error.message;
  }
});

// RIWAYAT TRANSAKSI
async function loadHistory() {
  const target = document.querySelector('#history-list');

  target.textContent = 'Memuat riwayat transaksi...';

  try {
    const response = await api('/api/shop/history');
    const rows = await response.json();

    if (!response.ok) {
      throw new Error(
        rows.message || 'Gagal memuat riwayat.'
      );
    }

    target.replaceChildren();

    if (!Array.isArray(rows) || !rows.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent =
        'Belum ada transaksi. Pesananmu akan muncul di sini.';

      target.appendChild(empty);
      return;
    }

    rows.forEach(item => {
      const row = document.createElement('article');
      row.className = 'history-row';

      const title = document.createElement('strong');
      title.textContent =
        `${item.kode_transaksi} · ${rupiah(item.total)}`;

      const detail = document.createElement('p');

      detail.textContent =
        `${item.metode_pembayaran} · Status transaksi: ${item.status_transaksi}` +
        `${item.status_verifikasi
          ? ` · Bukti: ${item.status_verifikasi}`
          : ''}` +
        `${item.catatan_admin
          ? ` · Catatan admin: ${item.catatan_admin}`
          : ''}`;

      row.append(title, detail);
      target.appendChild(row);
    });

  } catch (error) {
    target.textContent = error.message;
  }
}

// TOMBOL REFRESH RIWAYAT
document.querySelector('#refresh')
  .addEventListener('click', () => {
    loadHistory();
  });

// JALANKAN APLIKASI
async function initializeShop() {
  try {
    await loadCatalog();
  } catch (error) {
    console.error('Shop catalog error:', error);
    catalogEl.textContent = error.message;
  }

  await loadHistory();
}

initializeShop();

// NAVBAR AKTIF OTOMATIS SAAT SCROLL
const navItems = document.querySelectorAll(
  '.topbar nav a[data-section]'
);

const catalogSection = document.querySelector('#catalog');
const checkoutSection = document.querySelector('#checkout');
const historySection = document.querySelector('#history');

function updateActiveNav() {
  const position = window.scrollY + 150;

  let active = 'catalog';

  if (
    historySection &&
    position >= historySection.offsetTop
  ) {
    active = 'history';
  } else if (
    checkoutSection &&
    position >= checkoutSection.offsetTop
  ) {
    active = 'checkout';
  } else if (
    catalogSection &&
    position >= catalogSection.offsetTop
  ) {
    active = 'catalog';
  }

  navItems.forEach(item => {
    item.classList.toggle(
      'active',
      item.dataset.section === active
    );
  });
}

window.addEventListener('scroll', updateActiveNav, {
  passive: true
});

window.addEventListener('load', updateActiveNav);

updateActiveNav();