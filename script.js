import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getDatabase, ref, set, onValue, push, onDisconnect, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// 先ほど取得したFirebaseのConfigをここに貼ります
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  databaseURL: "https://YOUR_PROJECT_ID-default-rtdb.firebaseio.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

let currentUser = null;
let currentUsername = "";

// 画面要素の取得
const loginScreen = document.getElementById('login-screen');
const registerScreen = document.getElementById('register-screen');
const gameContainer = document.getElementById('game-container');
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// --- 認証ロジック ---
document.getElementById('show-register-btn').onclick = () => {
    loginScreen.style.display = 'none';
    registerScreen.style.display = 'block';
};

document.getElementById('register-btn').onclick = () => {
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;
    const username = document.getElementById('reg-username').value;
    
    createUserWithEmailAndPassword(auth, email, password).then((userCredential) => {
        // ユーザー名などをDBに保存
        set(ref(db, 'users/' + userCredential.user.uid), { username: username });
        currentUsername = username;
        startGame(userCredential.user.uid);
    }).catch(error => alert(error.message));
};

document.getElementById('login-btn').onclick = () => {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    signInWithEmailAndPassword(auth, email, password).catch(error => alert(error.message));
};

onAuthStateChanged(auth, (user) => {
    if (user) {
        onValue(ref(db, 'users/' + user.uid), (snapshot) => {
            currentUsername = snapshot.val().username;
            startGame(user.uid);
        }, { onlyOnce: true });
    }
});

// --- ゲーム開始と同期ロジック ---
let myPlayerRef;
function startGame(uid) {
    loginScreen.style.display = 'none';
    registerScreen.style.display = 'none';
    gameContainer.style.display = 'block';
    
    // 自分のプレイヤー情報をDBにセット
    myPlayerRef = ref(db, `players/${uid}`);
    set(myPlayerRef, {
        name: currentUsername, x: 1, y: 1, floor: 1, isBattling: false
    });
    // ログアウト・切断時にデータを消す
    onDisconnect(myPlayerRef).remove();

    // 他のプレイヤーの監視
    onValue(ref(db, 'players'), (snapshot) => {
        // ここで取得した他のプレイヤーの座標(x,y)とfloorを元に
        // Canvas上で透過描画を行います
        const players = snapshot.val();
        updateOtherPlayers(players);
    });
    
    // チャットの監視
    onValue(ref(db, 'chat'), (snapshot) => {
        const messages = snapshot.val();
        const chatBox = document.getElementById('chat-messages');
        chatBox.innerHTML = '';
        for (let id in messages) {
            const msg = messages[id];
            chatBox.innerHTML += `<div><strong>${msg.name}:</strong> ${msg.text}</div>`;
        }
        chatBox.scrollTop = chatBox.scrollHeight;
    });

    gameLoop();
}

// --- チャット・キーボード入力制御 ---
const chatInput = document.getElementById('chat-input');
let isTyping = false;

window.addEventListener('keydown', (e) => {
    if (e.key === 't' && !isTyping) {
        e.preventDefault();
        isTyping = true;
        chatInput.focus();
    } else if (e.key === 'Escape' && isTyping) {
        isTyping = false;
        chatInput.blur();
        chatInput.value = '';
    } else if (e.key === 'Enter' && isTyping) {
        if (chatInput.value.trim() !== '') {
            push(ref(db, 'chat'), {
                name: currentUsername, text: chatInput.value, timestamp: serverTimestamp()
            });
        }
        chatInput.value = '';
        isTyping = false;
        chatInput.blur();
    } else if (!isTyping) {
        // Pygameの操作ロジック（移動や決定など）をここに移植します
        // 移動したら myPlayerRef に新しい x, y を update() して同期します
    }
});

// --- ゲームループ (Pygameの代わり) ---
function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // ここにマップやプレイヤー、UIの描画処理を書いていきます
    
    requestAnimationFrame(gameLoop);
}

function updateOtherPlayers(players) {
    // 自分以外のプレイヤーが同じ階層にいれば、半透明で描画する処理をここに書きます
}