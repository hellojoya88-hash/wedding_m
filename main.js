(function () {
  const W = window.WEDDING;
  const $ = (s) => document.querySelector(s);
  const get = (path) => path.split(".").reduce((o, k) => (o ? o[k] : ""), W);
  const DOW = ["일", "월", "화", "수", "목", "금", "토"];

  // 텍스트 바인딩
  document.querySelectorAll("[data-bind]").forEach((el) => { el.textContent = get(el.dataset.bind) || ""; });

  // 날짜 (한국 시간 기준)
  const wedding = new Date(W.date);
  const kst = new Date(wedding.getTime() + 9 * 3600e3);
  const Y = kst.getUTCFullYear(), M = kst.getUTCMonth(), D = kst.getUTCDate(), h = kst.getUTCHours(), m = kst.getUTCMinutes();
  const pad = (n) => String(n).padStart(2, "0");
  const timeStr = `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}시${m ? " " + m + "분" : ""}`;

  $("#coverDate").textContent = `${Y}.${pad(M + 1)}.${pad(D)} ${DOW[kst.getUTCDay()]}요일 ${timeStr}`;
  $("#coverVenue").textContent = `${W.venue.name} ${W.venue.hall}`;
  $("#whenText").textContent = `${Y}년 ${M + 1}월 ${D}일 ${DOW[kst.getUTCDay()]}요일 ${timeStr}`;
  document.title = `${W.groom.name} ♥ ${W.bride.name} 결혼합니다`;

  // 달력
  const first = new Date(Date.UTC(Y, M, 1)).getUTCDay();
  const last = new Date(Date.UTC(Y, M + 1, 0)).getUTCDate();
  let cal = `<p class="cal-head">${Y}. ${M + 1}</p><div class="cal-grid">`;
  DOW.forEach((d, i) => (cal += `<span class="dow ${i === 0 ? "sun" : i === 6 ? "sat" : ""}">${d}</span>`));
  for (let i = 0; i < first; i++) cal += "<span></span>";
  for (let d = 1; d <= last; d++) {
    const w = (first + d - 1) % 7;
    cal += `<span class="${w === 0 ? "sun" : w === 6 ? "sat" : ""} ${d === D ? "day" : ""}">${d}</span>`;
  }
  $("#calendar").innerHTML = cal + "</div>";

  // 카운트다운
  function tick() {
    const diff = wedding - Date.now();
    const names = W.groom.name.slice(-2) + " ♥ " + W.bride.name.slice(-2);
    if (diff <= 0) {
      $("#countdown").innerHTML = "";
      const days = Math.floor(-diff / 864e5);
      $("#ddayText").innerHTML = days === 0 ? `오늘은 <em>${names}</em>의 결혼식입니다` : `<em>${names}</em>의 결혼식이 <em>${days}일</em> 지났습니다`;
      return;
    }
    const s = Math.floor(diff / 1000);
    const parts = [[Math.floor(s / 86400), "DAYS"], [Math.floor(s / 3600) % 24, "HOUR"], [Math.floor(s / 60) % 60, "MIN"], [s % 60, "SEC"]];
    $("#countdown").innerHTML = parts.map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join("");
    const dday = Math.ceil(diff / 864e5);
    $("#ddayText").innerHTML = `<em>${names}</em>의 결혼식이 <em>${dday}일</em> 남았습니다`;
  }
  tick(); setInterval(tick, 1000);

  // 표지 사진
  const cover = $("#coverPhoto");
  if (W.mainPhoto) cover.style.backgroundImage = `url("${W.mainPhoto}")`;
  else cover.classList.add("placeholder");

  // 갤러리
  const photos = W.gallery.length ? W.gallery : Array(9).fill("");
  const SHOW = 9;
  const gal = $("#gallery");
  function renderGallery(all) {
    gal.innerHTML = "";
    photos.forEach((src, i) => {
      if (!all && i >= SHOW) return;
      const b = document.createElement("button");
      b.setAttribute("aria-label", `사진 ${i + 1}`);
      if (src) b.style.backgroundImage = `url("${src}")`; else b.className = "ph";
      b.onclick = () => openLightbox(i);
      gal.appendChild(b);
    });
    if (!all && photos.length > SHOW) {
      const more = document.createElement("button");
      more.className = "more"; more.textContent = "사진 더보기 +";
      more.onclick = () => renderGallery(true);
      gal.appendChild(more);
    }
  }
  renderGallery(false);

  // 라이트박스 (스와이프 지원)
  const lb = $("#lightbox"); let cur = 0;
  function showPhoto() {
    const src = photos[cur];
    $("#lbImg").style.backgroundImage = src ? `url("${src}")` : "";
    $("#lbImg").className = "lb-img" + (src ? "" : " ph");
    $("#lbCount").textContent = `${cur + 1} / ${photos.length}`;
  }
  function openLightbox(i) { cur = i; showPhoto(); lb.hidden = false; document.body.style.overflow = "hidden"; }
  const move = (d) => { cur = (cur + d + photos.length) % photos.length; showPhoto(); };
  lb.querySelector(".prev").onclick = () => move(-1);
  lb.querySelector(".next").onclick = () => move(1);
  let sx = 0;
  lb.addEventListener("touchstart", (e) => (sx = e.touches[0].clientX), { passive: true });
  lb.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1); });

  // 모달 닫기 공통
  function closeAll() { lb.hidden = true; $("#contactModal").hidden = true; document.body.style.overflow = ""; }
  document.querySelectorAll("[data-close]").forEach((b) => (b.onclick = closeAll));
  $("#contactModal").onclick = (e) => { if (e.target.id === "contactModal") closeAll(); };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAll();
    if (!lb.hidden && e.key === "ArrowLeft") move(-1);
    if (!lb.hidden && e.key === "ArrowRight") move(1);
  });

  // 연락하기
  const tel = (p) => p.replace(/[^0-9+]/g, "");
  $("#contactList").innerHTML = [["신랑", W.groom], ["신부", W.bride]]
    .map(([l, p]) => `<div class="contact-row"><span>${l} ${p.name}</span><div>
      <a href="tel:${tel(p.phone)}" aria-label="전화">✆</a><a href="sms:${tel(p.phone)}" aria-label="문자">✉</a></div></div>`).join("");
  $("#contactBtn").onclick = () => { $("#contactModal").hidden = false; document.body.style.overflow = "hidden"; };

  // 오시는 길
  const v = W.venue, q = encodeURIComponent(v.mapQuery || v.name);
  $("#venueTel").textContent = "Tel. " + v.tel; $("#venueTel").href = "tel:" + tel(v.tel);
  $("#naverMap").href = `https://map.naver.com/p/search/${q}`;
  $("#kakaoMap").href = `https://map.kakao.com/link/map/${q},${v.lat},${v.lng}`;
  $("#tmap").href = `tmap://route?goalname=${q}&goalx=${v.lng}&goaly=${v.lat}`;
  $("#tmap").removeAttribute("target");
  $("#transport").innerHTML = v.transport.map((t) => `<dt>${t.title}</dt><dd>${t.desc}</dd>`).join("");

  // 복사 & 토스트
  let tt;
  function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 1800); }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); }
    catch { const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    toast(msg);
  }
  $("#copyAddr").onclick = () => copy(v.address, "주소가 복사되었습니다");
  $("#copyLink").onclick = () => copy(location.href, "청첩장 링크가 복사되었습니다");

  // 계좌
  function renderAcc(list, el) {
    $(el).innerHTML = list.map((a, i) => `<div class="acc-row"><p><small>${a.label}</small><br>${a.bank} ${a.number}<br><small>예금주 ${a.holder}</small></p>
      <button data-i="${i}">복사</button></div>`).join("");
    $(el).querySelectorAll("button").forEach((b) => (b.onclick = () => { const a = list[b.dataset.i]; copy(`${a.bank} ${a.number}`, "계좌번호가 복사되었습니다"); }));
  }
  renderAcc(W.accounts.groom, "#accGroom");
  renderAcc(W.accounts.bride, "#accBride");

  // 카카오톡 공유 (키가 있을 때만)
  window.addEventListener("load", () => {
    if (!W.kakaoJsKey || !window.Kakao) return;
    if (!Kakao.isInitialized()) Kakao.init(W.kakaoJsKey);
    const btn = $("#kakaoShare"); btn.hidden = false;
    const img = new URL(W.mainPhoto || "images/og.jpg", location.href).href;
    btn.onclick = () => Kakao.Share.sendDefault({
      objectType: "feed",
      content: { title: document.title, description: $("#whenText").textContent + "\n" + v.name, imageUrl: img,
        link: { mobileWebUrl: location.href, webUrl: location.href } },
      buttons: [{ title: "청첩장 보기", link: { mobileWebUrl: location.href, webUrl: location.href } }],
    });
  });

  // 스크롤 등장 효과
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();
