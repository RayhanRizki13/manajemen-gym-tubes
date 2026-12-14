
const token = sessionStorage.getItem('gymToken');
const userData = sessionStorage.getItem('gymUser');

const target = document.querySelector('#payments');
const message = document.querySelector('#message');
const countLabel = document.querySelector('#payment-count');
const refreshButton = document.querySelector('#refresh');

let proofUrls = [];

// CEK LOGIN DAN ROLE ADMIN
if (!token || !userData) {
  window.location.replace('/');
} else {
  try {
    const user = JSON.parse(userData);

    if (user.role !== 'ADMIN') {
      window.location.replace('/dashboard.html');
    }
  } catch {
    sessionStorage.clear();
    window.location.replace('/');
  }
}

// API
async function api(url, options = {}) {
  return fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });
}

// FORMAT RUPIAH
function rupiah(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

// MEMBUAT INFORMASI PEMBAYARAN
function makeDetail(label, value, extraClass = '') {
  const box = document.createElement('div');
  box.className = `detail-box ${extraClass}`.trim();

  const caption = document.createElement('span');
  caption.textContent = label;

  const content = document.createElement('strong');
  content.textContent = value || '-';

  box.append(caption, content);

  return box;
}

// TAMPILAN KOSONG
function showEmpty(title, description) {
  const empty = document.createElement('div');
  empty.className = 'empty-state';

  const heading = document.createElement('strong');
  heading.textContent = title;

  const detail = document.createElement('span');
  detail.textContent = description;

  empty.append(heading, detail);
  target.replaceChildren(empty);
}

// MEMBERSIHKAN URL GAMBAR
function releaseProofUrls() {
  proofUrls.forEach(url => URL.revokeObjectURL(url));
  proofUrls = [];
}

// MEMUAT DAFTAR PEMBAYARAN
async function loadPayments() {
  refreshButton.disabled = true;
  refreshButton.textContent = 'Memuat...';

  message.textContent = '';

  target.innerHTML = `
    <div class="empty-state">
      <strong>Memuat pembayaran...</strong>
      <span>Mohon tunggu sebentar.</span>
    </div>
  `;

  try {
    const response = await api('/api/shop/admin/pending');
    const rows = await response.json();

    if (!response.ok) {
      throw new Error(
        rows.message || 'Tidak dapat memuat pembayaran.'
      );
    }

    if (!Array.isArray(rows)) {
      throw new Error(
        'Format data pembayaran dari server tidak sesuai.'
      );
    }

    releaseProofUrls();

    countLabel.textContent = rows.length;

    if (!rows.length) {
      showEmpty(
        'Tidak ada pembayaran yang menunggu.',
        'Semua pembayaran sudah diperiksa.'
      );
      return;
    }

    target.replaceChildren();

    for (const payment of rows) {
      const card = document.createElement('article');
      card.className = 'payment-card';

      const info = document.createElement('div');
      info.className = 'payment-info';

      const kicker = document.createElement('p');
      kicker.className = 'payment-kicker';
      kicker.textContent = 'MENUNGGU VERIFIKASI';

      const title = document.createElement('h3');
      title.textContent =
        payment.kode_transaksi ||
        `Transaksi #${payment.transaksi_id}`;

      const details = document.createElement('div');
      details.className = 'payment-details';

      details.append(
        makeDetail('Nama member', payment.nama),
        makeDetail('Email', payment.email),
        makeDetail(
          'Metode pembayaran',
          payment.metode_pembayaran
        ),
        makeDetail(
          'Total pembayaran',
          rupiah(payment.total),
          'total'
        )
      );

      // CATATAN ADMIN
      const noteLabel = document.createElement('label');
      noteLabel.className = 'note-label';
      noteLabel.textContent = 'Catatan admin (opsional)';

      const note = document.createElement('input');
      note.className = 'note-input';
      note.type = 'text';
      note.maxLength = 255;
      note.placeholder = 'Contoh: Pembayaran sudah sesuai';

      // TOMBOL VERIFIKASI
      const actions = document.createElement('div');
      actions.className = 'payment-actions';

      const approve = document.createElement('button');
      approve.className = 'action-button btn-success';
      approve.type = 'button';
      approve.textContent = 'Terima pembayaran';

      const reject = document.createElement('button');
      reject.className = 'action-button btn-danger';
      reject.type = 'button';
      reject.textContent = 'Tolak pembayaran';

      // PROSES VERIFIKASI
      async function verify(keputusan) {
        approve.disabled = true;
        reject.disabled = true;

        message.textContent =
          'Menyimpan keputusan verifikasi...';

        try {
          const resultResponse = await api(
            `/api/shop/admin/${encodeURIComponent(payment.transaksi_id)}/verify`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({
                keputusan,
                catatan: note.value.trim()
              })
            }
          );

          const result = await resultResponse.json();

          if (!resultResponse.ok) {
            throw new Error(
              result.message || 'Verifikasi gagal.'
            );
          }

          message.textContent =
            result.message ||
            'Verifikasi berhasil disimpan.';

          await loadPayments();

        } catch (error) {
          message.textContent = error.message;
          approve.disabled = false;
          reject.disabled = false;
        }
      }

      approve.addEventListener('click', () => {
        if (
          confirm(
            'Pastikan dana sudah diterima. Terima pembayaran ini?'
          )
        ) {
          verify('DITERIMA');
        }
      });

      reject.addEventListener('click', () => {
        if (
          confirm(
            'Yakin ingin menolak bukti pembayaran ini?'
          )
        ) {
          verify('DITOLAK');
        }
      });

      actions.append(approve, reject);

      info.append(
        kicker,
        title,
        details,
        noteLabel,
        note,
        actions
      );

      // PANEL BUKTI PEMBAYARAN
      const proofPanel = document.createElement('div');
      proofPanel.className = 'proof-panel';

      const proofHeading = document.createElement('div');
      proofHeading.className = 'proof-heading';

      const proofTitle = document.createElement('strong');
      proofTitle.textContent = 'BUKTI PEMBAYARAN';

      const proofHint = document.createElement('span');
      proofHint.textContent = 'Preview gambar';

      proofHeading.append(proofTitle, proofHint);

      const imageWrap = document.createElement('div');
      imageWrap.className = 'proof-image-wrap';

      const image = document.createElement('img');
      image.className = 'proof-image';
      image.alt =
        `Bukti pembayaran ${
          payment.kode_transaksi || payment.transaksi_id
        }`;

      try {
        const proofResponse = await api(
          `/api/shop/admin/proof/${encodeURIComponent(payment.nama_file)}`
        );

        if (!proofResponse.ok) {
          throw new Error('Bukti tidak dapat dibuka.');
        }

        const blob = await proofResponse.blob();
        const objectUrl = URL.createObjectURL(blob);

        proofUrls.push(objectUrl);

        image.src = objectUrl;

        image.addEventListener('click', () => {
          window.open(objectUrl, '_blank', 'noopener');
        });

        imageWrap.append(image);

      } catch {
        const error = document.createElement('div');
        error.className = 'proof-error';

        error.textContent =
          'Preview bukti pembayaran tidak dapat dimuat. Coba muat ulang halaman.';

        imageWrap.append(error);
      }

      proofPanel.append(proofHeading, imageWrap);

      card.append(info, proofPanel);
      target.append(card);
    }

  } catch (error) {
    countLabel.textContent = '—';

    showEmpty(
      'Gagal memuat pembayaran',
      error.message
    );

  } finally {
    refreshButton.disabled = false;
    refreshButton.textContent = 'Muat ulang';
  }
}

// TOMBOL MUAT ULANG
refreshButton.addEventListener('click', loadPayments);

// JALANKAN HALAMAN
loadPayments();
