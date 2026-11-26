// ページ全体の動きをまとめる関数
function hajime() {
  // HTMLからパーツを取ってくる
  var form = document.getElementById("memo-form")
  var dateBox = document.getElementById("memo-date");
  var photoBox = document.getElementById("photo");
  let textBox = document.getElementById("memo-text");
  var listArea = document.getElementById("memo-list")
  const tabs = document.querySelectorAll(".tab-btn");

  // 絞り込みバーのパーツ
  var fLabel = document.getElementById("filter-label");
  var allBtn = document.getElementById("show-all-btn");

  // カレンダーのパーツ
  var calTitle = document.getElementById("calendar-title")
  var calDays = document.getElementById("calendar-days");
  var maeBtn = document.getElementById("prev-month");
  var tsugiBtn = document.getElementById("next-month");

  // 必要なパーツがないときはここで止める
  if (!form || !dateBox || !textBox || !listArea || !calDays) return;

  // 今えらんでいるカテゴリと日付を入れておく変数
  var now_cat = "家族";
  let erandaHi = null;
  var kariData = {};

  // 今の年と月を取得する
  var ima = new Date();
  var y_now = ima.getFullYear();
  var m_now = ima.getMonth();

  // 年・月・日を「2026-01-05」の形にする関数
  function makeDateStr(y, m, d) {
    var mm = String(m + 1)
    if (mm.length < 2) mm = "0" + mm;
    var dd = String(d);
    if (dd.length < 2) dd = "0" + dd;
    return y + "-" + mm + "-" + dd;
  }

  // 今日の日付を返す関数
  function kyou() {
    var t = new Date();
    return makeDateStr(t.getFullYear(), t.getMonth(), t.getDate())
  }

  // 「2026年11月27日」の日本語表示にする関数
  function henkan_jp(s) {
    var a = String(s || "").split("-");
    if (a.length != 3) return s;
    return Number(a[0]) + "年" + Number(a[1]) + "月" + Number(a[2]) + "日";
  }

  // 手入力された日付を「YYYY-MM-DD」にそろえる関数
  function hidukeCheck(str) {
    if (typeof str !== "string") return null;

    // 全角数字を半角数字になおす
    var han = str.trim().replace(/[０-９]/g, function(c) {
      return String.fromCharCode(c.charCodeAt(0) - 0xfee0);
    });

    // 年・月・日の数字を取り出す
    var y, m, d;
    var kekka = han.match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    var kekka2 = han.match(/^(\d{4})(\d{2})(\d{2})$/);

    if (kekka) {
      y = Number(kekka[1]); m = Number(kekka[2]); d = Number(kekka[3]);
    } else if (kekka2) {
      y = Number(kekka2[1]);
      m = Number(kekka2[2]);
      d = Number(kekka2[3]);
    } else {
      return null;
    }

    // 存在する日付かどうか確認する
    var chk = new Date(y, m - 1, d);
    if (chk.getFullYear() !== y || chk.getMonth() !== m - 1 || chk.getDate() !== d) {
      return null;
    }
    return makeDateStr(y, m - 1, d);
  }

  // 保存してあるメモを読みこむ関数
  function yomikomi() {
    var k = "simple_memory_" + now_cat;
    try {
      var raw = localStorage.getItem(k);
      if (!raw) return kariData[k] || [];
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];

      // データを1つずつ整えて配列にまとめる
      var res = [];
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (!it || typeof it !== "object") continue;
        res.push({
          id: it.id !== undefined ? it.id : "legacy_" + i,
          date: hidukeCheck(String(it.date || "")) || kyou(),
          text: typeof it.text === "string" ? it.text : "",
          photo: typeof it.photo === "string" ? it.photo : ""
        });
      }
      return res;
    } catch (e) {
      return kariData[k] || [];
    }
  }

  // メモをブラウザに保存する関数
  function hozon(arr) {
    var k = "simple_memory_" + now_cat;
    try {
      localStorage.setItem(k, JSON.stringify(arr));
      kariData[k] = arr;
      return true;
    } catch (e) {
      if (e && (e.name === "QuotaExceededError" || e.code === 22)) {
        alert("保存容量がいっぱいです。不要な思い出を削除してからお試しください。");
        return false;
      }
      kariData[k] = arr;
      return true;
    }
  }

  // 写真を小さくリサイズする関数
  function imgChisaku(file) {
    return new Promise(function(resolve, reject) {
      if (!file.type || !file.type.startsWith("image/")) {
        reject(new Error("画像ファイルを選択してください。"));
        return;
      }
      // ファイルを読みこんで画像サイズを計算する
      var r = new FileReader();
      r.onerror = function() { reject(new Error("画像の読み込みに失敗しました。")); };
      r.onload = function() {
        var img = new Image();
        img.onerror = function() { reject(new Error("この画像は読み込めませんでした。")); };
        img.onload = function() {
          try {
            var w = img.width;
            var h = img.height;
            var max = 800;
            if (w > max || h > max) {
              if (w > h) {
                h = Math.round((h * max) / w); w = max;
              } else {
                w = Math.round((w * max) / h); h = max;
              }
            }
            // canvasで縮小した画像データを作る
            var cv = document.createElement("canvas");
            cv.width = w; cv.height = h;
            var ctx = cv.getContext("2d");
            if (!ctx) { resolve(r.result); return; }
            ctx.drawImage(img, 0, 0, w, h);
            resolve(cv.toDataURL("image/jpeg", 0.7));
          } catch (err) {
            resolve(r.result);
          }
        };
        img.src = r.result;
      };
      r.readAsDataURL(file);
    });
  }

  // カテゴリにあわせて背景と入力欄の文字をかえる関数
  function haikeiKaeru() {
    var t = "other";
    if (now_cat == "家族") t = "family";
    else if (now_cat == "恋人") t = "lover";
    else if (now_cat == "友達") t = "friend";
    document.body.className = "theme-" + t;
    textBox.placeholder = now_cat + "の思い出を書いてください...";
  }

  // 上のカレンダーを作る関数
  function calKaku() {
    if (calTitle) calTitle.textContent = y_now + "年" + (m_now + 1) + "月";
    calDays.innerHTML = "";

    // メモがある日付を調べる
    var memos = yomikomi();
    var aruHi = {};
    for (var i = 0; i < memos.length; i++) {
      aruHi[memos[i].date] = true;
    }
    var todayStr = kyou();

    // 1日の曜日と月末の日数を出す
    var hajimeYoubi = new Date(y_now, m_now, 1).getDay();
    var matsu = new Date(y_now, m_now + 1, 0).getDate();

    // 1日までの空白マスを作る
    for (var j = 0; j < hajimeYoubi; j++) {
      var kara = document.createElement("span");
      kara.className = "day-empty";
      calDays.appendChild(kara);
    }

    // 1日から月末まで日付ボタンを並べる
    for (let day = 1; day <= matsu; day++) {
      const iso = makeDateStr(y_now, m_now, day);
      var youbi = (hajimeYoubi + day - 1) % 7;

      var b = document.createElement("button");
      b.type = "button";
      b.className = "day-cell";
      b.textContent = String(day);

      // 曜日・今日・記録あり・選択中のクラスをつける
      if (youbi === 0) b.classList.add("sun");
      if (youbi === 6) b.classList.add("sat");
      if (iso === todayStr) b.classList.add("today");
      if (aruHi[iso]) b.classList.add("has-memo");
      if (iso === erandaHi) b.classList.add("selected");

      // 日付ボタンを押したときの動き
      b.onclick = function() {
        if (erandaHi === iso) {
          erandaHi = null;
        } else {
          erandaHi = iso;
          dateBox.value = henkan_jp(iso);
        }
        zenbuKaku();
      };

      calDays.appendChild(b);
    }
  }

  // 下のメモ一覧を作る関数
  function memoKaku() {
    var zenbu = yomikomi();
    var dasu = [];

    // 日付を選んでいるときはその日だけ取り出す
    if (erandaHi) {
      for (var i = 0; i < zenbu.length; i++) {
        if (zenbu[i].date === erandaHi) dasu.push(zenbu[i]);
      }
    } else {
      dasu = zenbu;
    }

    // 絞り込みバーの表示を切り替える
    if (fLabel && allBtn) {
      if (erandaHi) {
        fLabel.textContent = henkan_jp(erandaHi) + " の思い出（" + dasu.length + "件）";
        allBtn.classList.remove("hidden");
      } else {
        fLabel.textContent = "すべての思い出（" + dasu.length + "件）";
        allBtn.classList.add("hidden");
      }
    }

    listArea.innerHTML = "";

    // メモが0件のときの案内を表示する
    if (dasu.length == 0) {
      var emp = document.createElement("div");
      emp.className = "empty-message";
      if (erandaHi) emp.textContent = henkan_jp(erandaHi) + " の記録はまだありません。";
      else emp.textContent = now_cat + "の思い出はまだありません。";
      listArea.appendChild(emp);
      return;
    }

    // メモを1件ずつカードにして並べる
    dasu.forEach(function(item) {
      var card = document.createElement("div");
      card.className = "memo-card";

      // 日付を表示
      var dDiv = document.createElement("div");
      dDiv.className = "memo-date";
      dDiv.textContent = henkan_jp(item.date);
      card.appendChild(dDiv);

      // 写真があれば表示
      if (item.photo) {
        var pic = document.createElement("img");
        pic.src = item.photo;
        pic.alt = "思い出の写真";
        pic.onerror = function() { pic.style.display = "none"; };
        card.appendChild(pic);
      }

      // 本文を表示
      var p = document.createElement("p");
      p.textContent = item.text;
      card.appendChild(p);

      // 削除ボタンを作る
      var del = document.createElement("button");
      del.type = "button";
      del.className = "delete-btn";
      del.textContent = "削除";
      del.onclick = function() {
        var imaList = yomikomi();
        var nextList = [];
        for (var k = 0; k < imaList.length; k++) {
          if (imaList[k].id !== item.id) nextList.push(imaList[k]);
        }
        if (hozon(nextList)) zenbuKaku();
      };
      card.appendChild(del);

      listArea.appendChild(card);
    });
  }

  // カレンダーとメモ一覧をまとめて更新する関数
  function zenbuKaku() {
    calKaku();
    memoKaku();
  }

  // カテゴリタブを押したときの動き
  for (var i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener("click", function() {
      for (var j = 0; j < tabs.length; j++) tabs[j].classList.remove("active");
      this.classList.add("active");
      now_cat = this.dataset.category || "その他";
      erandaHi = null;
      haikeiKaeru();
      zenbuKaku();
    });
  }

  // 前の月・次の月ボタンを押したときの動き
  if (maeBtn) {
    maeBtn.onclick = function() {
      m_now = m_now - 1;
      if (m_now < 0) { m_now = 11; y_now--; }
      calKaku();
    };
  }
  if (tsugiBtn) {
    tsugiBtn.onclick = function() {
      m_now = m_now + 1;
      if (m_now > 11) { m_now = 0; y_now++; }
      calKaku();
    };
  }

  // 「すべて表示」ボタンを押したときの動き
  if (allBtn) {
    allBtn.onclick = function() {
      erandaHi = null;
      zenbuKaku();
    };
  }

  // 保存ボタンを押したときの動き
  form.addEventListener("submit", async function(e) {
    e.preventDefault();
    var txt = textBox.value.trim();
    if (!txt) return;

    // 入力された日付をチェックする
    var hi = hidukeCheck(dateBox.value);
    if (!hi) {
      alert("日付は「2026年11月27日」のように正しく入力してください。");
      dateBox.focus();
      return;
    }

    // 写真があれば小さく変換する
    var f = (photoBox && photoBox.files) ? photoBox.files[0] : null;
    var pData = "";
    if (f) {
      try {
        pData = await imgChisaku(f);
      } catch (err) {
        alert(err.message || "画像の処理に失敗しました。");
        return;
      }
    }

    // 新しいメモを配列の先頭に追加する
    var list = yomikomi();
    list.unshift({
      id: Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      date: hi,
      text: txt,
      photo: pData
    });

    // 保存できたらカレンダーの月を合わせて入力欄をリセットする
    if (hozon(list)) {
      var sp = hi.split("-");
      y_now = Number(sp[0]);
      m_now = Number(sp[1]) - 1;

      dateBox.value = henkan_jp(hi);
      textBox.value = "";
      if (photoBox) photoBox.value = "";
      zenbuKaku();
    }
  });

  // 最初にページを開いたときの初期設定
  dateBox.value = henkan_jp(kyou());
  haikeiKaeru();
  zenbuKaku();
}

// ページの読み込みが終わったらhajime()を動かす
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", hajime);
} else {
  hajime();
}