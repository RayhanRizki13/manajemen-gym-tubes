
const form = document.querySelector('#auth-form');
const message = document.querySelector('#message');

const title = document.querySelector('#title');
const description = document.querySelector('#description');

const nameGroup = document.querySelector('#name-group');
const phoneGroup = document.querySelector('#phone-group');
const addressGroup = document.querySelector('#address-group');

const namaInput = document.querySelector('#nama');
const passwordInput = document.querySelector('#password');

const submitButton = document.querySelector('#submit-button');
const switchText = document.querySelector('#switch-text');
const switchButton = document.querySelector('#switch-mode');

let mode = 'login';

// Ganti tampilan Login dan Register
switchButton.addEventListener('click', () => {
  mode = mode === 'login' ? 'register' : 'login';

  const isRegister = mode === 'register';

  // Tampilkan atau sembunyikan field tambahan
  nameGroup.hidden = !isRegister;
  phoneGroup.hidden = !isRegister;
  addressGroup.hidden = !isRegister;

  namaInput.required = isRegister;

  // Animasi/perubahan tampilan form
  document.querySelector('.form-container')
    ?.classList.toggle('register-mode', isRegister);

  // Ubah teks
  title.textContent = isRegister
    ? 'Buat akun baru'
    : 'Selamat datang';

  description.textContent = isRegister
    ? 'Daftar untuk bergabung dengan gym kami.'
    : 'Masuk untuk mengelola membership gym Anda.';

  submitButton.textContent = isRegister
    ? 'Register'
    : 'Login';

  switchText.textContent = isRegister
    ? 'Sudah punya akun?'
    : 'Belum punya akun?';

  switchButton.textContent = isRegister
    ? 'Login'
    : 'Register';

  passwordInput.autocomplete = isRegister
    ? 'new-password'
    : 'current-password';

  message.textContent = '';
});

// Proses Login dan Register
form.addEventListener('submit', async (e) => {
  e.preventDefault();

  message.textContent = mode === 'register'
    ? 'Membuat akun...'
    : 'Memeriksa akun...';

  submitButton.disabled = true;

  const data = {
    email: document.querySelector('#email').value.trim(),
    password: passwordInput.value
  };

  // Tambahkan data jika sedang register
  if (mode === 'register') {
    data.nama = namaInput.value.trim();
    data.no_telepon = document.querySelector('#no_telepon').value.trim();
    data.alamat = document.querySelector('#alamat').value.trim();
  }

  try {
    const response = await fetch(
      mode === 'register'
        ? '/api/auth/register'
        : '/api/auth/login',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      }
    );

    const result = await response.json();

    if (!response.ok) {
      message.textContent = result.message || 'Terjadi kesalahan.';
      return;
    }

    // Jika registrasi berhasil
    if (mode === 'register') {
      message.textContent = 'Registrasi berhasil! Silakan login.';

      form.reset();
      switchButton.click();

      message.textContent = 'Registrasi berhasil! Silakan login.';
      return;
    }

    // Jika login berhasil
    sessionStorage.setItem('gymToken', result.token);
    sessionStorage.setItem('gymUser', JSON.stringify(result.user));

    window.location.href = '/dashboard.html';

  } catch (error) {
    console.error('Auth error:', error);
    message.textContent = 'Tidak dapat terhubung ke server.';
  } finally {
    submitButton.disabled = false;
  }
});
