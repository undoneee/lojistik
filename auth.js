// Basit mock auth entegrasyonu (Firebase kaldırıldı)
(function(){
  const listeners = [];
  function onChange(cb){ if (typeof cb === 'function') listeners.push(cb); }
  function emit(user){ listeners.forEach(l => { try { l(user); } catch {} }); }

  function getUser(){
    try { return JSON.parse(localStorage.getItem('mockUser')||'null'); } catch { return null; }
  }
  function setUser(u){ try { localStorage.setItem('mockUser', JSON.stringify(u)); } catch {} }

  function login(){
    const user = { id: Date.now(), displayName: 'Misafir', email: 'guest@example.com' };
    setUser(user); emit(user);
  }
  function logout(){ setUser(null); emit(null); }

  window.auth = { getUser, login, logout, onChange };
  // İlk yüklemede mevcut kullanıcıyı yay
  emit(getUser());
})();


