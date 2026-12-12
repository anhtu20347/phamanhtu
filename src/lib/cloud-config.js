const DEFAULT_CHRISTMAS_GREETING = `Gửi bạn,

Cảm ơn bạn đã ghé qua góc Giáng sinh nhỏ này của mình. Ước gì mình có thể mời bạn một ly ca cao nóng và cùng ngồi ngắm tuyết rơi dưới cây thông.

Chúc bạn một mùa Giáng sinh ấm áp bên những người bạn thương. Mong năm tới sẽ có thật nhiều ngày khiến bạn mỉm cười khi nhớ lại.

Nếu muốn, hãy để lại cho mình một lá thư trên cây nhé. Mình rất mong được đọc thư của bạn.

Anh Tú`;

const DEFAULT_CLOUD_CONFIG = {
  adminEmail: "phamanhtu2849@gmail.com",
  firebaseConfig: {
    apiKey: "AIzaSyCZCF7QKOlF2U2KGDoSRbIr_7VHWzJa5_k",
    authDomain: "du-an-ca.firebaseapp.com",
    databaseURL: "https://du-an-ca-default-rtdb.firebaseio.com",
    projectId: "du-an-ca",
    storageBucket: "du-an-ca.firebasestorage.app",
    messagingSenderId: "754514100191",
    appId: "1:754514100191:web:a2110bd884daf68d684e6a"
  }
};

function safeParseJSON(str, fallback) {
  try {
    return str ? JSON.parse(str) : fallback;
  } catch (e) {
    return fallback;
  }
}
