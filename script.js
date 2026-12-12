const $ = id => document.getElementById(id);
function el(tag, text, parent) {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}
function section(title) {
  const s = el("section", "", $("lesson"));
  el("h2", title, s);
  return s;
}
const LONG = 160; // explanations longer than this many characters are hidden behind a button
function prerequisite(p, parent) {
  if (typeof p === "string") { el("h3", p, parent); return; }
  el("h3", p.title, parent);
  const text = el("p", p.explain, parent);
  text.style.whiteSpace = "pre-line";
  if (p.explain.length <= LONG) return;
  const btn = el("button", "اعرض الشرح", parent);
  btn.type = "button";
  parent.insertBefore(btn, text);
  text.hidden = true;
  btn.setAttribute("aria-expanded", "false");
  btn.onclick = () => {
    text.hidden = !text.hidden;
    btn.textContent = text.hidden ? "اعرض الشرح" : "أخفِ الشرح";
    btn.setAttribute("aria-expanded", String(!text.hidden));
  };
}
function interactivePrerequisite(questions, parent) {
  const s = section("أسئلة تمهيدية");
  el("p", "تحقق من تذكرك للقوانين والوحدات قبل البدء.", s).className = "mt-0 text-slate-600";
  
  questions.forEach((q, qIndex) => {
    const article = el("article", "", s);
    article.className = "q prerequisite-question bg-blue-50";
    
    const title = el("h3", q.title, article);
    title.id = `prerequisite-q${qIndex}-title`;
    
    const choicesDiv = el("div", "", article);
    choicesDiv.className = "prerequisite-choices";
    choicesDiv.setAttribute("role", "group");
    choicesDiv.setAttribute("aria-labelledby", title.id);
    
    const feedback = el("p", "", article);
    feedback.className = "prerequisite-feedback";
    feedback.setAttribute("role", "status");
    
    let answered = false;
    q.options.forEach(opt => {
      const btn = button(opt.text, choicesDiv, () => {
        if (answered) return;
        answered = true;
        
        const isCorrect = opt.isCorrect;
        btn.classList.add(isCorrect ? "ok" : "no");
        
        if (!isCorrect) {
          // Highlight the correct answer
          const correctBtn = Array.from(choicesDiv.children).find(b => b.dataset.correct === "true");
          if (correctBtn) correctBtn.classList.add("ok");
        }
        
        Array.from(choicesDiv.children).forEach(b => b.disabled = true);
        
        feedback.classList.add(isCorrect ? "feedback-ok" : "feedback-no");
        feedback.textContent = isCorrect ? "إجابة صحيحة." : `إجابة غير صحيحة. تلميح: ${q.hint}`;
      });
      
      btn.dataset.correct = String(opt.isCorrect);
      const bdi = el("bdi", opt.text, btn);
      bdi.dir = "ltr";
    });
  });
}
function speakWord(text) {
  if (!("speechSynthesis" in window)) { alert("المتصفح لا يدعم نطق الكلمات"); return; }
  speechSynthesis.cancel();
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = "en-US";
  speech.rate = 0.8; // a little slower for learners
  const voice = speechSynthesis.getVoices().find(v => v.lang.startsWith("en"));
  if (voice) speech.voice = voice;
  speechSynthesis.speak(speech);
}
let motionWidgetId = 0;
function motionSim(parent, options = {}) {
  // Change the initial values and limits here to match another lesson's example.
  const config = {
    minVelocity: options.minVelocity === undefined ? 1 : options.minVelocity,
    maxVelocity: options.maxVelocity === undefined ? 10 : options.maxVelocity,
    initialVelocity: options.initialVelocity === undefined ? 5 : options.initialVelocity,
    initialTime: options.initialTime === undefined ? 4 : options.initialTime,
    maxTime: options.maxTime === undefined ? 8 : options.maxTime
  };
  const view = { width: 720, height: 550, left: 118, right: 690, top: 45, bottom: 325, trackY: 455 };
  const maxDistance = 80;
  const id = `motion-widget-${++motionWidgetId}`;
  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const format = value => String(Number(value.toFixed(1)));
  const xForTime = time => view.left + time / config.maxTime * (view.right - view.left);
  const yForDistance = distance => view.bottom - distance / maxDistance * (view.bottom - view.top);
  const xTickCount = 4;
  const xTicks = Array.from({ length: xTickCount + 1 }, (_, index) => config.maxTime * index / xTickCount);
  const yTickCount = maxDistance / 10;
  const grid = [
    ...xTicks.map((time, index) => {
      const x = xForTime(time);
      const labelX = index === 0 ? x + 14 : x;
      const labelAnchor = index === 0 ? "start" : "middle";
      return `<line class="motion-grid" x1="${x}" y1="${view.top}" x2="${x}" y2="${view.bottom}"/>
        <text class="motion-tick" x="${labelX}" y="${view.bottom + 34}" text-anchor="${labelAnchor}">${time}</text>`;
    }),
    ...Array.from({ length: yTickCount + 1 }, (_, index) => {
      const distance = maxDistance * index / yTickCount;
      const y = yForDistance(distance);
      return `<line class="motion-grid" x1="${view.left}" y1="${y}" x2="${view.right}" y2="${y}"/>
        <text class="motion-tick" x="${view.left - 14}" y="${y + 8}" text-anchor="end">${format(distance)}</text>`;
    })
  ].join("");
  const roadMarks = Array.from({ length: yTickCount + 1 }, (_, index) => {
    const distance = index * 10;
    const x = view.left + distance / maxDistance * (view.right - view.left);
    const label = distance === 0 || distance === maxDistance ? `${distance} m` : String(distance);
    return `<line class="motion-road-tick" x1="${x}" y1="${view.trackY - 10}" x2="${x}" y2="${view.trackY + 10}"/>
      <text class="motion-track-label" x="${x}" y="${view.trackY + 70}" text-anchor="middle">${label}</text>`;
  }).join("");
  const box = el("div", "", parent);
  box.className = "motion-widget";
  box.innerHTML = `<div class="motion-layout" dir="rtl">
    <div class="motion-chart-region">
      <div class="motion-chart-shell">
        <div class="motion-canvas">
          <svg class="motion-chart-svg" viewBox="0 0 ${view.width} ${view.height}" role="img" aria-labelledby="${id}-title ${id}-description">
            <title id="${id}-title">منحنى المسافة والزمن</title>
            <desc id="${id}-description">خط يوضح العلاقة بين المسافة والزمن عند سرعة ثابتة. يمكن تحريك النقطة لتغيير الزمن والمسافة.</desc>
            <defs>
              <marker id="${id}-arrow" markerWidth="8" markerHeight="8" refX="5" refY="3" orient="auto">
                <path d="M0,0 L0,6 L6,3 z" fill="#475569"/>
              </marker>
            </defs>
            <g>${grid}</g>
            <line class="motion-axis" x1="${view.left}" y1="${view.bottom}" x2="${view.right + 4}" y2="${view.bottom}" marker-end="url(#${id}-arrow)"/>
            <line class="motion-axis" x1="${view.left}" y1="${view.bottom}" x2="${view.left}" y2="${view.top - 5}" marker-end="url(#${id}-arrow)"/>
            <text class="motion-axis-label" x="${(view.left + view.right) / 2}" y="${view.bottom + 105}" text-anchor="middle" direction="rtl" style="unicode-bidi:plaintext">الزمن t (s)</text>
            <text class="motion-axis-label" x="30" y="${(view.top + view.bottom) / 2}" text-anchor="middle" direction="rtl" style="unicode-bidi:plaintext" transform="rotate(-90 30 ${(view.top + view.bottom) / 2})">المسافة d (m)</text>
            <path id="${id}-line" class="motion-line"/>
            <g aria-hidden="true">
              <line id="${id}-guide-horizontal" class="motion-guide"/>
              <line id="${id}-guide-vertical" class="motion-guide"/>
            </g>
            <line class="motion-vehicle-track" x1="${view.left}" y1="${view.trackY}" x2="${view.right}" y2="${view.trackY}"/>
            <g aria-hidden="true">${roadMarks}</g>
            <text id="${id}-vehicle" class="motion-vehicle" x="${view.left}" y="${view.trackY + 8}" text-anchor="middle" aria-hidden="true">🚗</text>
          </svg>
          <button id="${id}-point" class="graph-point" type="button" role="slider" aria-label="حرك النقطة لتغيير الزمن والمسافة"
            aria-valuemin="0" aria-valuemax="${config.maxTime}" aria-valuenow="${config.initialTime}"></button>
        </div>
      </div>
    </div>
    <div class="motion-controls">
      <div class="motion-speed-control">
        <label for="${id}-velocity">تغيير السرعة (v)
          <output id="${id}-velocity-value" class="motion-velocity-value" dir="ltr">${config.initialVelocity} m/s</output>
        </label>
        <input id="${id}-velocity" type="range" min="${config.minVelocity}" max="${config.maxVelocity}" step="1" value="${config.initialVelocity}" aria-label="تغيير السرعة بالمتر لكل ثانية">
      </div>
      <div class="motion-readout" aria-live="polite">
        <p>الزمن: <strong id="${id}-time-value"></strong> <bdi dir="ltr">s</bdi></p>
        <p>المسافة: <strong id="${id}-distance-value"></strong> <bdi dir="ltr">m</bdi></p>
      </div>
      <div class="motion-equation" dir="ltr"><div>d = v × t</div><output id="${id}-equation"></output></div>
      <p class="motion-instruction">اسحب النقطة على الخط، أو استخدم أسهم لوحة المفاتيح لتغيير الزمن.</p>
      <div class="motion-legend"></div>
    </div>
  </div>`;

  const svg = box.querySelector("svg");
  const speed = box.querySelector(`#${id}-velocity`);
  const point = box.querySelector(`#${id}-point`);
  const line = box.querySelector(`#${id}-line`);
  const horizontalGuide = box.querySelector(`#${id}-guide-horizontal`);
  const verticalGuide = box.querySelector(`#${id}-guide-vertical`);
  const vehicle = box.querySelector(`#${id}-vehicle`);
  const velocityValue = box.querySelector(`#${id}-velocity-value`);
  const timeValue = box.querySelector(`#${id}-time-value`);
  const distanceValue = box.querySelector(`#${id}-distance-value`);
  const equation = box.querySelector(`#${id}-equation`);
  const state = {
    time: clamp(config.initialTime, 0, config.maxTime),
    vehicleX: view.left,
    animation: 0
  };

  function moveVehicle(targetX) {
    cancelAnimationFrame(state.animation);
    const startX = state.vehicleX, start = performance.now(), duration = 220;
    function animate(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      state.vehicleX = startX + (targetX - startX) * eased;
      vehicle.setAttribute("x", state.vehicleX.toFixed(1));
      if (progress < 1) state.animation = requestAnimationFrame(animate);
    }
    state.animation = requestAnimationFrame(animate);
  }

  function update() {
    const velocity = Number(speed.value);
    const distance = velocity * state.time;
    const x = xForTime(state.time), y = yForDistance(distance);
    line.setAttribute("d", `M ${view.left} ${view.bottom} L ${view.right} ${yForDistance(velocity * config.maxTime)}`);
    horizontalGuide.setAttribute("x1", view.left);
    horizontalGuide.setAttribute("y1", y);
    horizontalGuide.setAttribute("x2", x);
    horizontalGuide.setAttribute("y2", y);
    verticalGuide.setAttribute("x1", x);
    verticalGuide.setAttribute("y1", y);
    verticalGuide.setAttribute("x2", x);
    verticalGuide.setAttribute("y2", view.bottom);
    point.style.left = `${x / view.width * 100}%`;
    point.style.top = `${y / view.height * 100}%`;
    point.setAttribute("aria-valuenow", format(state.time));
    point.setAttribute("aria-valuetext", `الزمن ${format(state.time)} s، المسافة ${format(distance)} m`);
    velocityValue.textContent = `${velocity} m/s`;
    timeValue.textContent = format(state.time);
    distanceValue.textContent = format(distance);
    equation.textContent = `d = ${velocity} × ${format(state.time)} = ${format(distance)} m`;
    moveVehicle(view.left + distance / maxDistance * (view.right - view.left));
  }

  function setTime(time) {
    state.time = Math.round(clamp(time, 0, config.maxTime) * 10) / 10;
    update();
  }
  function pointerTime(event) {
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const cursor = svg.createSVGPoint();
    cursor.x = event.clientX;
    cursor.y = event.clientY;
    const graphPoint = cursor.matrixTransform(matrix.inverse());
    setTime((graphPoint.x - view.left) / (view.right - view.left) * config.maxTime);
  }

  speed.addEventListener("input", update);
  point.addEventListener("pointerdown", event => {
    event.preventDefault();
    point.classList.add("is-dragging");
    point.setPointerCapture(event.pointerId);
  });
  point.addEventListener("pointermove", event => {
    if (point.hasPointerCapture(event.pointerId)) pointerTime(event);
  });
  const stopDragging = () => point.classList.remove("is-dragging");
  point.addEventListener("pointerup", stopDragging);
  point.addEventListener("pointercancel", stopDragging);
  point.addEventListener("keydown", event => {
    const step = event.shiftKey ? 1 : 0.1;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") setTime(state.time + step);
    else if (event.key === "ArrowLeft" || event.key === "ArrowDown") setTime(state.time - step);
    else if (event.key === "Home") setTime(0);
    else if (event.key === "End") setTime(config.maxTime);
    else return;
    event.preventDefault();
  });

  legend([
    { symbol: "d", meaning: "المسافة، ووحدتها m" },
    { symbol: "v", meaning: "السرعة، ووحدتها m/s" },
    { symbol: "t", meaning: "الزمن، ووحدته s" },
    { symbol: "×", meaning: "علامة الضرب" }
  ], box.querySelector(".motion-legend"));
  update();
}
function positionTimeGraphActivity(parent) {
  function graphSection(title, description) {
    const graph = el("section", "", parent);
    graph.className = "position-graph-panel";
    el("h2", title, graph);
    if (description) el("p", description, graph);
    return graph;
  }

  const axes = graphSection(
    "محاور الرسم البياني",
    "نضع الزمن على المحور الأفقي والموضع على المحور الرأسي. كل نقطة تبين موضع الجسم عند زمن محدد."
  );
  const axesShell = el("div", "", axes);
  axesShell.className = "position-graph-shell";
  axesShell.innerHTML = `<div class="position-graph-y-title">الموضع <bdi dir="ltr">d</bdi> (m)</div>
    <svg class="position-graph-svg" viewBox="0 0 640 340" role="img" aria-label="محاور موضع وزمن مع تدريج واضح" dir="ltr">
      <g class="position-graph-grid">
        <path d="M92 42H570 M92 104H570 M92 166H570 M92 228H570 M212 42V290 M331 42V290 M451 42V290 M570 42V290"/>
      </g>
      <path class="position-graph-axis" d="M92 290H592 M92 308V42"/>
      <path class="position-graph-arrow" d="M592 290l-12-6v12z M92 42l-6 12h12z"/>
      <g class="position-graph-tick">
        <text x="92" y="319" text-anchor="middle">0</text><text x="212" y="319" text-anchor="middle">2</text>
        <text x="331" y="319" text-anchor="middle">4</text><text x="451" y="319" text-anchor="middle">6</text>
        <text x="570" y="319" text-anchor="middle">8</text>
        <text x="75" y="295" text-anchor="end">0</text><text x="75" y="233" text-anchor="end">20</text>
        <text x="75" y="171" text-anchor="end">40</text><text x="75" y="109" text-anchor="end">60</text>
        <text x="75" y="47" text-anchor="end">80</text>
      </g>
    </svg>
    <div class="position-graph-x-title">الزمن <bdi dir="ltr">t</bdi> (s)</div>`;

  const slope = graphSection(
    "الميل هو السرعة المتجهة",
    "نختار نقطتين على الخط ونرسم مثلثاً قائماً لقراءة التغير في الزمن والتغير في الموضع."
  );
  const slopeShell = el("div", "", slope);
  slopeShell.className = "position-graph-shell";
  slopeShell.innerHTML = `<div class="position-graph-y-title">الموضع <bdi dir="ltr">d</bdi> (m)</div>
    <svg class="position-graph-svg" viewBox="0 0 640 340" role="img" aria-label="مثلث الميل بين نقطتين على خط موضع وزمن" dir="ltr">
      <path class="position-graph-grid" d="M92 270H570 M92 205H570 M92 140H570 M92 75H570"/>
      <path class="position-graph-axis" d="M92 300H592 M92 308V42"/>
      <path class="position-graph-arrow" d="M592 300l-12-6v12z M92 42l-6 12h12z"/>
      <path class="position-graph-slope" d="M105 278L530 62"/>
      <path class="position-graph-slope-triangle" d="M200 230H430V113Z"/>
      <circle cx="200" cy="230" r="7" class="position-graph-point"></circle>
      <circle cx="430" cy="113" r="7" class="position-graph-point"></circle>
      <text class="position-graph-delta" x="315" y="254" text-anchor="middle">Δt</text>
      <text class="position-graph-delta" x="450" y="177" text-anchor="middle">Δd</text>
      <text class="position-graph-point-label" x="185" y="216" text-anchor="end">النقطة 1</text>
      <text class="position-graph-point-label" x="445" y="108" text-anchor="start">النقطة 2</text>
    </svg>
    <div class="position-graph-x-title">الزمن <bdi dir="ltr">t</bdi> (s)</div>`;
  const equation = el("div", "", slope);
  equation.className = "motion-equation position-graph-equation";
  el("div", "الميل = السرعة المتجهة", equation);
  const expression = el("bdi", "Δd / Δt = (d₂ − d₁) / (t₂ − t₁)", equation);
  expression.dir = "ltr";
  const steeperNote = el("p", "كلما كان الخط أكثر انحداراً (أكثر ميلاً)، كانت السرعة أكبر.", slope);
  steeperNote.className = "position-graph-steeper-note";

  const reader = graphSection(
    "قارئ الرسم البياني التفاعلي",
    "اختر خطاً لتلاحظ كيف يخبرنا شكل منحنى الموضع والزمن عن حركة الجسم."
  );
  const readerShell = el("div", "", reader);
  readerShell.className = "position-graph-shell";
  readerShell.innerHTML = `<div class="position-graph-y-title">الموضع <bdi dir="ltr">d</bdi> (m)</div>
    <svg class="position-graph-svg" viewBox="0 0 640 360" role="img" aria-label="ثلاثة خطوط تمثل السكون والسرعة الثابتة والسرعة المتغيرة" dir="ltr">
      <path class="position-graph-grid" d="M92 50H570 M92 112H570 M92 175H570 M92 238H570 M212 50V300 M331 50V300 M451 50V300 M570 50V300"/>
      <path class="position-graph-axis" d="M92 300H592 M92 308V42"/>
      <path class="position-graph-arrow" d="M592 300l-12-6v12z M92 42l-6 12h12z"/>
      <g class="position-graph-tick">
        <text x="92" y="326" text-anchor="middle">0</text><text x="212" y="326" text-anchor="middle">2</text>
        <text x="331" y="326" text-anchor="middle">4</text><text x="451" y="326" text-anchor="middle">6</text>
        <text x="570" y="326" text-anchor="middle">8</text>
        <text x="75" y="305" text-anchor="end">0</text><text x="75" y="243" text-anchor="end">20</text>
        <text x="75" y="180" text-anchor="end">40</text><text x="75" y="117" text-anchor="end">60</text>
        <text x="75" y="55" text-anchor="end">80</text>
      </g>
      <path class="position-graph-line position-graph-line--a" data-line="A" d="M100 210H560"/>
      <path class="position-graph-line position-graph-line--b is-active" data-line="B" d="M100 285L560 70"/>
      <path class="position-graph-line position-graph-line--c" data-line="C" d="M100 285C220 280 320 240 385 175S495 85 560 55"/>
    </svg>
    <div class="position-graph-x-title">الزمن <bdi dir="ltr">t</bdi> (s)</div>`;

  const choices = el("div", "", reader);
  choices.className = "position-graph-choices";
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", "اختر منحنى الحركة");
  const lineCopy = {
    A: "الموضع لا يتغير مع الزمن، إذن الجسم ساكن (السرعة = صفر).",
    B: "الموضع يتغير بمعدل ثابت، إذن الجسم يتحرك بسرعة ثابتة.",
    C: "معدل التغير ليس ثابتاً، الجسم يتسارع أو يتباطأ."
  };
  const lineButtons = ["A", "B", "C"].map(key => {
    const label = key === "A" ? "خط أفقي" : key === "B" ? "خط مائل" : "خط منحني";
    const choice = button(`${key} · ${label}`, choices);
    choice.className = `position-graph-choice position-graph-choice--${key.toLowerCase()}`;
    choice.dataset.line = key;
    choice.setAttribute("aria-pressed", String(key === "B"));
    choice.setAttribute("aria-controls", "position-graph-explanation");
    return choice;
  });
  const explanation = el("p", lineCopy.B, reader);
  explanation.id = "position-graph-explanation";
  explanation.className = "position-graph-explanation";
  explanation.dataset.line = "B";
  const lines = reader.querySelectorAll(".position-graph-line");

  lineButtons.forEach(choice => {
    choice.addEventListener("click", () => {
      const selected = choice.dataset.line;
      lineButtons.forEach(item => item.setAttribute("aria-pressed", String(item === choice)));
      lines.forEach(line => line.classList.toggle("is-active", line.dataset.line === selected));
      explanation.textContent = lineCopy[selected];
      explanation.dataset.line = selected;
    });
  });

  const story = graphSection(
    "قصة الحركة: إلى السوق ثم العودة",
    "يمثل الخط الصاعد مشيك إلى السوق، والأفقي توقفك للحديث مع صديق، والهابط عودتك إلى المنزل."
  );
  const storyShell = el("div", "", story);
  storyShell.className = "position-graph-shell";
  storyShell.innerHTML = `<div class="position-graph-y-title">الموضع <bdi dir="ltr">d</bdi> (m)</div>
    <svg class="position-graph-svg" viewBox="0 0 640 180" role="img" aria-label="مخطط رحلة إلى السوق ثم التوقف والعودة إلى المنزل" dir="ltr">
      <path class="position-graph-axis" d="M75 132H590 M75 140V25"/>
      <path class="position-graph-arrow" d="M590 132l-12-6v12z M75 25l-6 12h12z"/>
      <path class="position-graph-story-line" d="M88 122L235 48H380L565 122"/>
      <circle class="position-graph-story-point" cx="235" cy="48" r="6"></circle>
      <circle class="position-graph-story-point" cx="380" cy="48" r="6"></circle>
      <text class="position-graph-story-label" x="160" y="160" text-anchor="middle">إلى السوق</text>
      <text class="position-graph-story-label" x="307" y="160" text-anchor="middle">توقف</text>
      <text class="position-graph-story-label" x="480" y="160" text-anchor="middle">عودة للمنزل</text>
    </svg>
    <div class="position-graph-x-title">الزمن <bdi dir="ltr">t</bdi> (s)</div>`;
}
function button(text, parent, action) {
  const b = el("button", text, parent);
  b.type = "button";
  b.onclick = action;
  return b;
}
function legend(list, parent) {
  const table = el("table", "", parent);
  table.style.fontSize = "0.9em";
  list.forEach(x => {
    const r = el("tr", "", table);
    const symbol = el("td", x.symbol, r);
    symbol.dir = "ltr";
    symbol.style.cssText = "font-weight:bold;font-style:italic;text-align:center;width:4em";
    el("td", x.meaning, r);
  });
}
function vocabularyPractice(words, parent) {
  const practice = el("section", "", parent);
  practice.className = "practice vocabulary-section";
  const heading = el("div", "", practice);
  heading.className = "vocabulary-header";
  el("span", "📖", heading).className = "vocabulary-header-icon";
  el("h2", "مفردات علمية جديدة", heading);
  const subtitle = el("p", "الطلاب الأعزاء، هذه أهم المفردات العلمية الواردة في الدرس:", practice);
  subtitle.className = "vocabulary-subtitle";
  if (!words || words.length === 0) {
    el("p", "ستُضاف مفردات هذا الدرس قريباً.", practice).className = "vocabulary-empty";
    return practice;
  }

  const list = el("div", "", practice);
  list.className = "vocabulary-list";
  words.forEach(term => {
    const row = el("article", "", list);
    row.className = "vocabulary-row";
    row.dir = "rtl";
    const arabic = el("strong", term.ar, row);
    arabic.className = "vocabulary-arabic";
    const english = el("bdi", term.en, row);
    english.className = "vocabulary-term";
    english.dir = "ltr";
    const partOfSpeech = term.partOfSpeech || "اسم";
    const badgeText = term.review ? `${partOfSpeech} · مراجعة` : partOfSpeech;
    const badge = el("span", badgeText, row);
    badge.className = `vocabulary-part${partOfSpeech.includes("صفة") ? " is-adjective" : ""}`;
    const audio = button("🔊", row, () => speakWord(term.en));
    audio.className = "vocabulary-audio";
    audio.setAttribute("aria-label", `استمع إلى نطق ${term.en}`);
    audio.title = `استمع إلى ${term.en}`;
  });

  const game = el("div", "", practice);
  game.className = "vocab-quiz";
  el("h3", "اختبر مفرداتك: استمع واختر المعنى", game);
  if (words.length < 2) {
    el("p", "أضف مفردتين على الأقل إلى الدرس لتشغيل الاختبار.", game);
    return practice;
  }
  el("p", "استمع إلى الكلمة الإنجليزية، ثم اختر معناها بالعربية.", game);
  const replay = button("أعد الاستماع", game, () => speakWord(words[current].en));
  replay.setAttribute("aria-label", "أعد الاستماع إلى الكلمة الإنجليزية");
  replay.hidden = true;
  const start = button("ابدأ الاختبار", game, askQuestion);
  const choices = el("div", "", game);
  let current = 0, correct = 0, answered = 0;
  const score = el("p", "النتيجة: 0 من 0", game);
  const feedback = el("p", "", game);
  feedback.className = "vocab-feedback";
  const nextQuestion = button("كلمة جديدة", game, askQuestion);
  nextQuestion.hidden = true;

  function askQuestion() {
    start.hidden = true;
    replay.hidden = false;
    current = Math.floor(Math.random() * words.length);
    choices.replaceChildren();
    feedback.textContent = "";
    feedback.className = "vocab-feedback";
    nextQuestion.hidden = true;
    const distractors = words.map((_, index) => index).filter(index => index !== current);
    for (let n = distractors.length - 1; n > 0; n--) {
      const swap = Math.floor(Math.random() * (n + 1));
      [distractors[n], distractors[swap]] = [distractors[swap], distractors[n]];
    }
    const options = distractors.slice(0, 3);
    options.push(current);
    for (let n = options.length - 1; n > 0; n--) {
      const swap = Math.floor(Math.random() * (n + 1));
      [options[n], options[swap]] = [options[swap], options[n]];
    }
    options.forEach(index => {
      const option = button(words[index].ar, choices, () => {
        Array.from(choices.children).forEach(choice => { choice.disabled = true; });
        answered++;
        if (index === current) {
          correct++;
          feedback.textContent = "إجابة صحيحة!";
          feedback.className = "vocab-feedback ok";
        } else {
          feedback.textContent = `إجابة غير صحيحة. المعنى الصحيح: ${words[current].ar}`;
          feedback.className = "vocab-feedback no";
        }
        score.textContent = `النتيجة: ${correct} من ${answered}`;
        nextQuestion.hidden = false;
      });
      option.className = "vocab-choice";
      option.dir = "rtl";
    });
    speakWord(words[current].en);
  }
  return practice;
}
function explanation(steps) {
  const s = section("الشرح");
  const count = el("p", "", s), body = el("div", "", s), nav = el("div", "", s);
  let n = 0;
  const prev = button("السابق", nav, () => go(n - 1));
  const next = button("التالي", nav, () => go(n + 1));
  function go(k) {
    n = Math.min(Math.max(k, 0), steps.length - 1);
    const step = steps[n];
    body.replaceChildren();
    count.textContent = `الخطوة ${n + 1} من ${steps.length}`;
    el("h3", step.title, body);
    el("p", step.text, body);
    if (step.symbols) legend(step.symbols, body);
    // SVG is shown as an image, so any script inside it cannot run
    if (step.svg) {
      const img = el("img", "", body);
      img.alt = step.title;
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(step.svg);
    }
    prev.disabled = n === 0;
    next.disabled = n === steps.length - 1;
    math(body);
  }
  go(0);
  return k => { go(k); s.scrollIntoView({ behavior: "smooth" }); };
}
function examples(list) {
  const s = section("أمثلة محلولة");
  s.classList.add("examples-card");
  list.forEach(x => {
    el("h3", x.question, s);
    const solution = el("ol", "", s);
    solution.hidden = true;
    x.steps.forEach(step => {
      math(el("li", step, solution));
    });
    const b = button("إظهار الحل", s, () => {
      solution.hidden = !solution.hidden;
      b.textContent = solution.hidden ? "إظهار الحل" : "إخفاء الحل";
      b.setAttribute("aria-expanded", String(!solution.hidden));
    });
    b.className = "secondary-button";
    b.setAttribute("aria-expanded", "false");
  });
}
const KEY = "physics-tutor-progress-v2";
const LESSON_FEEDBACK_URLS = Object.freeze({
  googleForm: "https://docs.google.com/forms/d/e/1FAIpQLScXUE9cPkpJ-WfV9JTbZYAkCjZE9_-MhEd5NIoUtEpHRwlHoA/viewform?usp=pp_url&entry.752638018=",
  telegram: "https://t.me/physics_sudan_gradeoneBot?start=lesson"
});
const STATIC_CONTENT_LESSONS = new Set([4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
function hasLessonContent(index) {
  const lesson = LESSONS[index];
  return Boolean(lesson && (
    lesson.staticContent === true ||
    STATIC_CONTENT_LESSONS.has(index) ||
    lesson.interactiveLesson ||
    (Array.isArray(lesson.steps) && lesson.steps.length) ||
    (Array.isArray(lesson.quiz) && lesson.quiz.length)
  ));
}
const MENU_UNITS = [
  { title: "الوحدة الأولى: الفيزياء والمنهج العلمي", chapters: [{ start: 0, end: 4 }] },
  { title: "الوحدة الثانية: الحركة", chapters: [{ start: 4, end: 9 }] },
  {
    title: "الوحدة الثالثة: القوة",
    chapters: [
      { start: 9, end: 12, title: "الفصل الأول: القوى في بعد واحد" },
      { start: 12, end: 15, title: "الفصل الثاني: القوى في بعدين" },
      { start: 15, end: 19, title: "الفصل الثالث: الحركة في بعدين" }
    ]
  }
];
const AVAILABLE_LESSONS = new Set(LESSONS.map((_, index) => index).filter(hasLessonContent));
const UNIT_LESSON_NUMBERS = new Map([[4, 1], [5, 2], [6, 3], [7, 4], [8, 5], [9, 1], [10, 2], [11, 3], [12, 1], [13, 2], [14, 3], [15, 1], [16, 2], [17, 3], [18, 4]]);
const LESSON_ROUTES = new Map([
  [0, "lesson1.html"], [1, "lesson2.html"], [2, "lesson3.html"], [3, "lesson4.html"],
  [4, "unit2_lesson1.html"], [5, "unit2_lesson2.html"], [6, "lesson7.html"],
  [7, "unit2_lesson4.html"], [8, "unit2_lesson5.html"], [9, "unit3_lesson1.html"],
  [10, "unit3_lesson2.html"], [11, "unit3_lesson3.html"], [12, "unit3_lesson4.html"],
  [13, "unit3_lesson5.html"], [14, "unit3_lesson6.html"], [15, "unit3_lesson7.html"],
  [16, "unit3_lesson8.html"], [17, "unit3_lesson9.html"], [18, "unit3_lesson10.html"]
]);
const menuButtons = Array(LESSONS.length);
const menuGroups = [];
let activeLesson = -1;
function buildMenu() {
  MENU_UNITS.forEach((unit, unitIndex) => {
    const group = el("div", "", $("menu-groups"));
    group.className = "menu-unit";
    const contents = el("div", "", group);
    contents.id = `unit-lessons-${unitIndex}`;
    const toggle = button("", group, () => {
      setUnitExpanded(unitIndex, contents.hidden);
    });
    toggle.className = "unit-toggle";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", contents.id);
    const title = el("span", unit.title, toggle);
    const progress = el("span", "", toggle);
    progress.className = "unit-progress";
    menuGroups.push({ title: unit.title, start: unit.chapters[0].start, end: unit.chapters[unit.chapters.length - 1].end, contents, toggle, progress });

    unit.chapters.forEach(chapter => {
      if (chapter.title) el("h3", chapter.title, contents).className = "chapter-title";
      for (let i = chapter.start; i < chapter.end && i < LESSONS.length; i++) {
        if (!hasLessonContent(i)) continue;
        const lessonButton = el("a", "", contents);
        lessonButton.href = LESSON_ROUTES.get(i) || `lesson${i + 1}.html`;
        lessonButton.className = "lesson-button";
        menuButtons[i] = lessonButton;
      }
    });
    group.insertBefore(toggle, contents);
    setUnitExpanded(unitIndex, false);
  });
}
function setUnitExpanded(index, expanded) {
  const group = menuGroups[index];
  if (!group) return;
  group.contents.hidden = !expanded;
  group.toggle.setAttribute("aria-expanded", String(expanded));
}
function updateUnitProgress() {
  menuGroups.forEach(group => {
    let done = 0, total = 0;
    for (let i = group.start; i < group.end && i < LESSONS.length; i++) {
      if (!hasLessonContent(i)) continue;
      total++;
      if (finished.has(LESSONS[i].title)) done++;
    }
    group.progress.textContent = `${done} من ${total}`;
  });
}
function updateLessonProgress() {
  const group = menuGroups.find(item => activeLesson >= item.start && activeLesson < item.end);
  let done = 0, total = 0;
  if (group) {
    for (let index = group.start; index < group.end && index < LESSONS.length; index++) {
      if (!hasLessonContent(index)) continue;
      total++;
      if (finished.has(LESSONS[index].title)) done++;
    }
    $("lesson-progress-caption").textContent = `تقدم ${group.title.split(":")[0]}`;
    $("lesson-progress").setAttribute("aria-label", `نسبة إكمال ${group.title}`);
  } else {
    total = hasLessonContent(activeLesson) ? 1 : 0;
    done = total && finished.has(LESSONS[activeLesson].title) ? 1 : 0;
    $("lesson-progress-caption").textContent = "تقدم هذا الدرس";
    $("lesson-progress").setAttribute("aria-label", "نسبة إكمال الدرس");
  }
  const percent = total ? Math.round(done / total * 100) : 0;
  $("lesson-progress-label").textContent = percent === 100 ? `${percent}% · مكتملة ✓` : `${percent}%`;
  $("lesson-progress").setAttribute("aria-valuenow", String(percent));
  $("lesson-progress-fill").style.width = `${percent}%`;
}
function loadDone() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(saved)) throw new TypeError("Saved lesson progress must be an array.");
    const validTitles = new Set(Array.from(AVAILABLE_LESSONS, index => LESSONS[index].title));
    const completed = new Set(saved.filter(title => validTitles.has(title)));
    if (completed.size !== saved.length) {
      try {
        localStorage.setItem(KEY, JSON.stringify([...completed]));
      } catch (error) {
        console.error("Unable to clean invalid saved lesson progress.", error);
      }
    }
    return completed;
  } catch (error) {
    console.error("Unable to load saved lesson progress.", error);
    $("progress-status").textContent = "تعذر تحميل التقدم المحفوظ؛ ستبدأ جلسة جديدة.";
    return new Set();
  }
}
const finished = loadDone();
function syncLessonCompletionButton(i, message) {
  const lesson = LESSONS[i];
  const container = document.querySelector(`[data-lesson-completion="${i}"]`);
  if (!lesson || !container) return;
  const complete = finished.has(lesson.title);
  const button = container.querySelector("button");
  const status = container.querySelector(".lesson-completion-status");
  button.textContent = complete ? "✓ أكملت الدرس" : "أكملت الدرس";
  button.setAttribute("aria-pressed", String(complete));
  status.textContent = message === undefined
    ? (complete ? "أحسنت! أكملت هذا الدرس" : "")
    : message;
}
function setLessonFinished(i, complete) {
  if (!hasLessonContent(i)) return;
  const title = LESSONS[i].title;
  if (complete) finished.add(title);
  else finished.delete(title);
  try {
    localStorage.setItem(KEY, JSON.stringify([...finished]));
  } catch (error) {
    console.error("Unable to save lesson progress.", error);
    $("progress-status").textContent = "تعذر حفظ التقدم في هذا المتصفح.";
  }
  label(i);
  updateLessonProgress();
  syncLessonCompletionButton(i, complete ? "أحسنت! أكملت هذا الدرس" : "تم إلغاء إكمال الدرس.");
}
function markFinished(i) {
  setLessonFinished(i, true);
}
function label(i) {
  const L = LESSONS[i];
  const item = menuButtons[i];
  if (!item) return;
  const lessonNumber = UNIT_LESSON_NUMBERS.get(i) || i + 1;
  item.textContent = `${finished.has(L.title) ? "✓ " : ""}${lessonNumber}. ${L.title}`;
  item.classList.toggle("active", activeLesson === i);
  if (activeLesson === i) item.setAttribute("aria-current", "page");
  else item.removeAttribute("aria-current");
  updateUnitProgress();
}
function clearProgress() {
  finished.clear();
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem("physics-tutor-done");
    $("progress-status").textContent = "تم مسح التقدم المحفوظ.";
  } catch (error) {
    console.error("Unable to clear saved lesson progress.", error);
    $("progress-status").textContent = "تعذر مسح التقدم المحفوظ من هذا المتصفح.";
  }
  menuButtons.forEach((item, index) => {
    if (item) label(index);
  });
  document.querySelectorAll("[data-lesson-completion]").forEach(container => {
    syncLessonCompletionButton(Number(container.dataset.lessonCompletion), "");
  });
  updateLessonProgress();
}
function renderLessonCompletionButton(index, parent) {
  if (!hasLessonContent(index) || parent.querySelector(`[data-lesson-completion="${index}"]`)) return;
  const container = el("div", "", parent);
  container.className = "lesson-completion";
  container.dataset.lessonCompletion = String(index);
  const complete = button("", container, () => {
    setLessonFinished(index, !finished.has(LESSONS[index].title));
  });
  complete.className = "lesson-completion-button";
  complete.setAttribute("aria-pressed", "false");
  const status = el("p", "", container);
  status.className = "lesson-completion-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.setAttribute("aria-atomic", "true");
  syncLessonCompletionButton(index);
  const navigation = parent.querySelector(".lesson-navigation");
  if (navigation) parent.insertBefore(container, navigation);
  else parent.appendChild(container);
}
function renderLessonFeedback(index, parent) {
  if (parent.querySelector(`[data-lesson-feedback="${index}"]`)) return;
  const lesson = LESSONS[index];
  if (!lesson || !hasLessonContent(index)) return;

  const lessonNumber = UNIT_LESSON_NUMBERS.get(index) || index + 1;
  const section = el("section", "", parent);
  section.className = "lesson-feedback";
  section.dataset.lessonFeedback = String(index);
  const heading = el("h2", "رأيك يهمنا", section);
  heading.id = `lesson-feedback-heading-${index}`;
  section.setAttribute("aria-labelledby", heading.id);

  const actions = el("div", "", section);
  actions.className = "lesson-feedback-actions";
  const formLink = el("a", "أبلغ عن خطأ أو أرسل رأيك", actions);
  formLink.href = `${LESSON_FEEDBACK_URLS.googleForm}${encodeURIComponent(`${lessonNumber}. ${lesson.title}`)}`;
  formLink.target = "_blank";
  formLink.rel = "noopener";
  formLink.className = "lesson-feedback-link lesson-feedback-primary";
  formLink.setAttribute("aria-label", `أبلغ عن خطأ أو أرسل رأيك في الدرس ${lessonNumber}: ${lesson.title}`);

  const telegramLink = el("a", "تواصل عبر تيليجرام", actions);
  telegramLink.href = `${LESSON_FEEDBACK_URLS.telegram}${lessonNumber}`;
  telegramLink.target = "_blank";
  telegramLink.rel = "noopener";
  telegramLink.className = "lesson-feedback-link lesson-feedback-secondary";
  telegramLink.setAttribute("aria-label", `تواصل عبر تيليجرام بشأن الدرس ${lessonNumber}: ${lesson.title}`);

  el("p", "اكتب رأيك أو الخطأ الذي وجدته. لا تكتب معلومات شخصية. في تيليجرام يظهر اسمك لصاحبة الموقع.", section)
    .className = "lesson-feedback-note";
  const status = el("p", "", section);
  status.className = "lesson-feedback-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const handleOfflineClick = event => {
    if (navigator.onLine === false) {
      event.preventDefault();
      status.textContent = "أنت غير متصل بالإنترنت. اتصل بالإنترنت ثم حاول مجدداً.";
    }
  };
  formLink.addEventListener("click", handleOfflineClick);
  telegramLink.addEventListener("click", handleOfflineClick);
}
function buildQuiz(L, i, holder, goToStep) {
  holder.replaceChildren();
  const quiz = el("section", "", holder);
  el("h2", "اختبر نفسك", quiz);
  const score = el("p");
  score.setAttribute("role", "status");
  score.setAttribute("aria-live", "polite");
  let right = 0, done = 0;
  L.quiz.forEach(q => {
    const d = el("div", "", quiz); d.className = "q";
    el("h3", q.question, d);
    const buttons = q.options.map(o => {
      const b = button(o, d);
      b.dir = "auto";
      b.className = "quiz-option-button";
      return b;
    });
    const why = el("p", "", d);
    why.setAttribute("role", "status");
    why.setAttribute("aria-live", "polite");
    buttons.forEach((b, k) => b.onclick = () => {
      buttons.forEach(x => x.disabled = true);
      b.classList.add(k === q.answer ? "ok" : "no");
      buttons[q.answer].classList.add("ok");
      why.textContent = (k === q.answer ? "إجابة صحيحة. " : "إجابة غير صحيحة. ") + q.why;
      why.className = k === q.answer ? "feedback-ok" : "feedback-no";
      if (k === q.answer) right++;
      else button("راجع الشرح", why, () => goToStep(q.step || 0)).style.display = "block";
      if (++done === L.quiz.length) {
        const passed = right / done >= 0.6;
        score.textContent = passed
          ? `نتيجتك: ${right} من ${done} · اجتزت الاختبار.`
          : `نتيجتك: ${right} من ${done} · أجب عن 60٪ على الأقل لإكمال الدرس.`;
        if (passed) markFinished(i);
        const retry = button("أعد المحاولة", quiz, () => {
          buildQuiz(L, i, holder, goToStep);
          holder.scrollIntoView({ behavior: "smooth" });
        });
        retry.className = "secondary-button";
      }
      updateLessonProgress();
      math(d);
    });
  });
  quiz.appendChild(score);
  math(quiz);
}
function renderLessonNavigation(index, parent, includeFeedback = true) {
  renderLessonCompletionButton(index, parent);
  if (includeFeedback) renderLessonFeedback(index, parent);
  const nav = el("nav", "", parent);
  nav.className = "next-lesson lesson-navigation";
  nav.setAttribute("aria-label", "التنقل بين الدروس");

  const previous = el("a", "", nav);
  previous.className = "lesson-nav-button lesson-nav-previous";
  previous.href = index === 0 ? "index.html" : LESSON_ROUTES.get(index - 1) || "index.html";
  previous.textContent = index === 0 ? "العودة إلى الرئيسية"
    : index === 6 ? "الدرس السابق: الموضع والزمن"
      : index === 7 ? "الدرس السابق: منحنى الموقع والزمن"
        : index === 10 ? "الدرس السابق: القوة والحركة"
          : index === 11 ? "الدرس السابق: قوانين نيوتن في الحركة"
            : index === 12 ? "الدرس السابق: القوى المتفاعلة"
              : index === 13 ? "الدرس السابق: المتجهات"
                : index === 14 ? "الدرس السابق: الاحتكاك"
                  : index === 15 ? "الدرس السابق: القوة والحركة في بعدين"
                    : index === 16 ? "الدرس السابق: حركة المقذوفات"
                      : index === 17 ? "الدرس السابق: الحركة الدائرية المنتظمة"
                        : index === 18 ? "الدرس السابق: السرعة المتجهة النسبية"
                      : "الدرس السابق";

  const next = el("a", "", nav);
  next.className = "lesson-nav-button lesson-nav-next";
  next.href = index === 18 ? "assessment5.html" : index === 3 ? "assessment1.html" : LESSON_ROUTES.get(index + 1) || (index >= 12 ? "index.html#unit-three" : "index.html");
  next.textContent = index === 3 ? "تقويم الوحدة الأولى"
    : index === 6 ? "الدرس التالي: السرعة المتجهة"
      : index === 9 ? "الدرس التالي: قوانين نيوتن في الحركة"
        : index === 10 ? "الدرس التالي: القوى المتفاعلة"
          : index === 11 ? "الدرس التالي: المتجهات"
            : index === 12 ? "الدرس التالي: الاحتكاك"
              : index === 13 ? "الدرس التالي: القوة والحركة في بعدين"
                : index === 14 ? "الدرس التالي: حركة المقذوفات"
                  : index === 15 ? "الدرس التالي: الحركة الدائرية المنتظمة"
                    : index === 16 ? "الدرس التالي: السرعة المتجهة النسبية"
                      : index === 17 ? "الدرس التالي: الجاذبية"
                        : index === 18 ? "تقويم الفصل الثالث"
                          : index >= 19 ? "العودة إلى الوحدة الثالثة"
                      : "الدرس التالي";
}
function renderLessonSummary(L, parent) {
  if (!Array.isArray(L.summary) || L.summary.length === 0) return;
  const summary = el("section", "", parent);
  summary.className = "summary-card";
  el("h2", "ملخص الدرس", summary);
  const list = el("ul", "", summary);
  L.summary.forEach(item => el("li", item, list));
}
function renderLessonBreadcrumb(index, lesson, parent) {
  const unitIndex = MENU_UNITS.findIndex(unit => unit.chapters.some(chapter => index >= chapter.start && index < chapter.end));
  const unit = MENU_UNITS[unitIndex] || MENU_UNITS[0];
  const unitHref = unitIndex === 1 ? "index.html#unit-two" : unitIndex === 2 ? "index.html#unit-three" : "index.html#lessons";
  const breadcrumb = el("nav", "", parent);
  breadcrumb.className = "lesson-breadcrumb";
  breadcrumb.setAttribute("aria-label", "مسار التنقل");

  const home = el("a", "الرئيسية", breadcrumb);
  home.href = "index.html";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const unitLink = el("a", unit.title, breadcrumb);
  unitLink.href = unitHref;
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const current = el("span", lesson.title, breadcrumb);
  current.setAttribute("aria-current", "page");
}
function renderMathematicsLesson(i, L) {
  const main = $("lesson");
  function recordTask() { updateLessonProgress(); }

  // 1. Prerequisites
  interactivePrerequisite([
    {
      title: "١. إذا كان القانون v = d / t، فكيف نكتب القانون لجعل الزمن t هو موضوع القانون؟",
      options: [
        { text: "t = v × d", isCorrect: false },
        { text: "t = d / v", isCorrect: true },
        { text: "t = d + v", isCorrect: false }
      ],
      hint: "أعد ترتيب القانون بقسمة المسافة على السرعة لإيجاد الزمن."
    },
    {
      title: "٢. إذا كانت المسافة بالمتر (m) والزمن بالثواني (s)، فما وحدة قياس السرعة؟",
      options: [
        { text: "متر (m)", isCorrect: false },
        { text: "ثانية (s)", isCorrect: false },
        { text: "متر/ثانية (m/s)", isCorrect: true }
      ],
      hint: "اقسم وحدة المسافة على وحدة الزمن."
    }
  ], main);

  // 2. GPS Strategy
  const strategy = section("استراتيجية حل المسائل (GPS)");
  el("p", "اتبع هذه الخطوات الأربع لتنظيم الحل والتحقق من النتيجة.", strategy).className = "mt-0 text-slate-600";
  const grid = el("div", "", strategy);
  grid.className = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4";
  
  const steps = [
    { num: "١", icon: "📋", title: "المعطيات", text: "استخرج الأرقام والمعلومات المعطاة." },
    { num: "٢", icon: "🎯", title: "المطلوب", text: "حدد الكمية التي تبحث عنها." },
    { num: "٣", icon: "📐", title: "القانون", text: "اختر القانون الذي يربط المعطيات بالمطلوب." },
    { num: "٤", icon: "🧮", title: "التعويض والحل", text: "عوّض بالأرقام، واحسب وتأكد من الوحدات." }
  ];
  
  steps.forEach(step => {
    const card = el("article", "", grid);
    card.className = "problem-solving-step";
    el("span", step.num, card).className = "problem-solving-step-number";
    el("span", step.icon, card).className = "problem-solving-step-icon";
    const div = el("div", "", card);
    el("h3", step.title, div).className = "m-0 text-blue-900";
    el("p", step.text, div).className = "mb-0 mt-1";
  });

  // 3. Magic Triangle
  const triangleSec = section("مثلث العلاقة");
  const triGrid = el("div", "", triangleSec);
  triGrid.className = "grid grid-cols-1 items-center gap-4 md:grid-cols-2";
  
  const triCard = el("article", "", triGrid);
  triCard.className = "rounded-2xl border border-blue-200 bg-blue-50 p-5 text-center";
  triCard.innerHTML = `<svg class="magic-triangle" viewBox="0 0 200 180" role="img"><polygon class="magic-triangle-shape" points="100,8 8,172 192,172"></polygon><line class="magic-triangle-divider" x1="54" y1="90" x2="146" y2="90"></line><line class="magic-triangle-divider" x1="100" y1="90" x2="100" y2="172"></line><text class="magic-triangle-label" x="100" y="67" text-anchor="middle" direction="ltr">d</text><text class="magic-triangle-label" x="70" y="139" text-anchor="middle" direction="ltr">v</text><text class="magic-triangle-label" x="130" y="139" text-anchor="middle" direction="ltr">t</text></svg>`;
  
  const triText = el("div", "", triGrid);
  el("p", "غَطِّ على المتغير الذي تريده، وسيخبرك المثلث كيف تحسبه.", triText).className = "text-lg font-bold text-blue-900";
  const ul = el("ul", "", triText); ul.className = "space-y-2";
  el("li", "لإيجاد المسافة: ", ul).innerHTML += "<bdi dir='ltr'>d = v × t</bdi>";
  el("li", "لإيجاد السرعة: ", ul).innerHTML += "<bdi dir='ltr'>v = d / t</bdi>";
  el("li", "لإيجاد الزمن: ", ul).innerHTML += "<bdi dir='ltr'>t = d / v</bdi>";

  // 4. Warning
  const warning = section("توحيد الوحدات");
  const warnDiv = el("div", "", warning);
  warnDiv.className = "rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-950 shadow-sm";
  el("p", "⚠️ تنبيه هام: قبل التعويض، تأكد أن جميع الوحدات من نفس النظام! مثلاً: حوّل الدقائق إلى ثوانٍ قبل القسمة.", warnDiv).className = "m-0 font-bold";

  // 5. Example
  const example = section("مثال محلول");
  example.classList.add("examples-card");
  el("p", "قطع راكب دراجة مسافة 1500 m في زمن 5 min. احسب سرعته بوحدة (m/s).", example);
  const solBox = el("div", "", example);
  solBox.hidden = true;
  solBox.className = "mt-4 rounded-xl border border-teal-200 bg-white p-4";
  solBox.innerHTML = `<ol class="m-0 space-y-3"><li>المعطيات: <bdi dir="ltr">d = 1500 m</bdi>، <bdi dir="ltr">t = 5 min</bdi>. نحول الزمن: <bdi dir="ltr">5 × 60 = 300 s</bdi>.</li><li>القانون: <bdi dir="ltr">v = d / t</bdi>.</li><li>الحل: <bdi dir="ltr">v = 1500 / 300 = 5 m/s</bdi>.</li></ol>`;
  
  const solBtn = button("إظهار الحل", example, () => {
    solBox.hidden = !solBox.hidden;
    solBtn.textContent = solBox.hidden ? "إظهار الحل" : "إخفاء الحل";
    solBtn.setAttribute("aria-expanded", String(!solBox.hidden));
  });
  solBtn.className = "secondary-button";
  solBtn.setAttribute("aria-expanded", "false");

  // 6. Vocabulary (Using your existing function!)
  L.vocabulary = [
    { en: "Equation", ar: "معادلة", partOfSpeech: "اسم" },
    { en: "Variable", ar: "متغير", partOfSpeech: "اسم" },
    { en: "Substitute", ar: "يعوض", partOfSpeech: "فعل" },
    { en: "Unit Consistency", ar: "توحيد الوحدات", partOfSpeech: "اسم" }
  ];
    // Add these to the end of renderMathematicsLesson in script.js
  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [strategy, triangleSec, warning]; // These are the sections it will scroll to if they get a question wrong
    (targets[step] || strategy).scrollIntoView({ behavior: "smooth", block: "start" });
  });

  vocabularyPractice(L.vocabulary, main);

  // 7. Navigation
  renderLessonNavigation(i, main);
}

function renderForceAndMotionLesson(i, L) {
  const main = $("lesson");
  function recordTask() { updateLessonProgress(); }

  // 1. Prerequisites
  interactivePrerequisite([
    {
      title: "١. ماذا يحدث إذا دفعت كرة ساكنة بيدك؟",
      options: [
        { text: "تبقى ساكنة", isCorrect: false },
        { text: "تتحرك في اتجاه الدفع", isCorrect: true },
        { text: "تتحرك في الاتجاه المعاكس", isCorrect: false }
      ],
      hint: "الدفع هو نوع من القوة، والقوة تغير حالة الحركة."
    },
    {
      title: "٢. ما الذي يجعل السيارة تتوقف عند الضغط على الفرامل؟",
      options: [
        { text: "قوة الاحتكاك", isCorrect: true },
        { text: "قوة الجاذبية", isCorrect: false },
        { text: "القصور الذاتي", isCorrect: false }
      ],
      hint: "الفرامل تولد قوة معاكسة لاتجاه الحركة."
    }
  ], main);

  // 2. Definition of Force
  const forceSec = section("1. ما هي القوة؟");
  const forceDiv = el("div", "", forceSec);
  forceDiv.className = "bg-white rounded-xl shadow-sm border border-slate-200 p-6";
  el("p", "القوة هي مؤثر خارجي يؤثر على جسم فيغير من حالته الحركية (من السكون إلى الحركة أو العكس) أو يغير من شكل الجسم. القوة كمية متجهة، أي لها مقدار واتجاه.", forceDiv);
  const forceBox = el("div", "", forceDiv);
  forceBox.className = "mt-4 flex flex-col md:flex-row gap-4 text-center";
  forceBox.innerHTML = `
    <div class="flex-1 bg-blue-50 p-4 rounded-lg border border-blue-200">
      <span class="text-3xl mb-2 block">👉</span>
      <strong class="text-blue-900 block">الدفع (Push)</strong>
      <p class="text-sm text-slate-600 mt-1">تطبيق قوة لتحريك الجسم بعيداً.</p>
    </div>
    <div class="flex-1 bg-green-50 p-4 rounded-lg border border-green-200">
      <span class="text-3xl mb-2 block">👈</span>
      <strong class="text-green-900 block">السحب (Pull)</strong>
      <p class="text-sm text-slate-600 mt-1">تطبيق قوة لجذب الجسم نحوك.</p>
    </div>
  `;

  // 3. Net Force (Interactive visual)
  const netForceSec = section("2. القوة المحصلة (Net Force)");
  el("p", "القوة المحصلة هي مجموع القوى المؤثرة على الجسم مع مراعاة اتجاهاتها.", netForceSec).className = "text-slate-600 mb-4";
  
  const netGrid = el("div", "", netForceSec);
  netGrid.className = "grid grid-cols-1 md:grid-cols-2 gap-4";
  
  // Same direction
  const sameDir = el("article", "", netGrid);
  sameDir.className = "bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center";
  el("h3", "قوى في نفس الاتجاه", sameDir).className = "font-bold text-blue-900 mb-2";
  sameDir.innerHTML += `<div class="flex items-center justify-center gap-4 text-2xl font-bold text-slate-700 dir-ltr" dir="ltr">
    <span class="text-blue-600">5N →</span> + <span class="text-blue-600">10N →</span> = <span class="text-teal-600">15N →</span>
  </div>
  <p class="text-sm text-slate-500 mt-2">نجمع القوتين.</p>`;

  // Opposite direction
  const oppDir = el("article", "", netGrid);
  oppDir.className = "bg-white p-4 rounded-xl border border-slate-200 shadow-sm text-center";
  el("h3", "قوى في اتجاهين متعاكسين", oppDir).className = "font-bold text-blue-900 mb-2";
  oppDir.innerHTML += `<div class="flex items-center justify-center gap-4 text-2xl font-bold text-slate-700 dir-ltr" dir="ltr">
    <span class="text-red-600">← 15N</span> - <span class="text-blue-600">10N →</span> = <span class="text-red-600">← 5N</span>
  </div>
  <p class="text-sm text-slate-500 mt-2">نطرح القوتين، والاتجاه للقوة الأكبر.</p>`;

  // 4. Balanced vs Unbalanced
  const balanceSec = section("3. القوى المتوازنة وغير المتوازنة");
  const balanceGrid = el("div", "", balanceSec);
  balanceGrid.className = "grid grid-cols-1 md:grid-cols-2 gap-4 mt-4";
  
  const balanced = el("div", "", balanceGrid);
  balanced.className = "bg-blue-50 border border-blue-200 p-5 rounded-xl";
  el("h3", "⚖️ قوى متوازنة (Balanced)", balanced).className = "font-bold text-blue-900 mb-2";
  el("p", "القوة المحصلة = صفر. الجسم يبقى ساكناً أو يتحرك بسرعة ثابتة.", balanced).className = "text-sm text-slate-700";

  const unbalanced = el("div", "", balanceGrid);
  unbalanced.className = "bg-orange-50 border border-orange-200 p-5 rounded-xl";
  el("h3", "🚀 قوى غير متوازنة (Unbalanced)", unbalanced).className = "font-bold text-orange-900 mb-2";
  el("p", "القوة المحصلة ≠ صفر. الجسم يتسارع في اتجاه القوة المحصلة.", unbalanced).className = "text-sm text-slate-700";

  // 5. Summary & Quiz
  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [forceSec, netForceSec, balanceSec];
    (targets[step] || forceSec).scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // 6. Vocabulary & Navigation
  vocabularyPractice(L.vocabulary, main);
  renderLessonNavigation(i, main);
}

function renderNewtonLawsLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. ما وحدة قياس القوة؟",
      options: [
        { text: "النيوتن", isCorrect: true },
        { text: "الجول", isCorrect: false },
        { text: "الكيلوجرام", isCorrect: false }
      ],
      hint: "تقاس القوة في النظام الدولي بوحدة النيوتن."
    },
    {
      title: "٢. ماذا يحدث لجسم إذا كانت القوة المحصلة المؤثرة عليه صفراً؟",
      options: [
        { text: "يتسارع دائماً", isCorrect: false },
        { text: "يبقى ساكناً أو يتحرك بسرعة ثابتة", isCorrect: true },
        { text: "تتغير كتلته", isCorrect: false }
      ],
      hint: "تصف هذه الحالة قانون نيوتن الأول."
    }
  ], main);

  const firstLaw = section("١. قانون نيوتن الأول: القصور الذاتي");
  const inertiaCard = el("article", "", firstLaw);
  inertiaCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "يميل الجسم إلى المحافظة على حالته الحركية. يبقى ساكناً أو يستمر في الحركة بسرعة ثابتة ما لم تؤثر فيه قوة محصلة.", inertiaCard);
  const busVisual = el("div", "", inertiaCard);
  busVisual.className = "mt-4 grid grid-cols-1 items-center gap-3 rounded-xl bg-blue-50 p-4 text-center sm:grid-cols-[1fr_auto_1fr]";
  const bus = el("div", "", busVisual);
  el("span", "🚌", bus).className = "block text-4xl";
  el("strong", "تتوقف الحافلة فجأة", bus);
  el("span", "←", busVisual).className = "text-3xl font-bold text-teal-700";
  const passenger = el("div", "", busVisual);
  el("span", "🧍", passenger).className = "block text-4xl";
  el("strong", "يميل الراكب إلى الأمام", passenger);
  el("p", "يواصل جسم الراكب حركته إلى الأمام بسبب القصور الذاتي.", inertiaCard).className = "mb-0 mt-3 text-slate-600";

  const secondLaw = section("٢. قانون نيوتن الثاني: القوة والكتلة والتسارع");
  const forceCard = el("article", "", secondLaw);
  forceCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "تزداد القوة المحصلة بزيادة الكتلة أو التسارع، وتساوي حاصل ضربهما:", forceCard);
  const formula = el("div", "", forceCard);
  formula.className = "my-4 rounded-xl bg-teal-50 p-4 text-center text-3xl font-extrabold text-teal-800";
  const formulaText = el("bdi", "F = m × a", formula);
  formulaText.dir = "ltr";
  const solvedExample = el("div", "", forceCard);
  solvedExample.className = "rounded-lg border border-slate-200 bg-slate-50 p-4";
  el("h3", "مثال محلول", solvedExample);
  const question = el("p", "", solvedExample);
  question.append("سيارة كتلتها ");
  const mass = el("bdi", "10 kg", question);
  mass.dir = "ltr";
  question.append(" تتحرك بتسارع ");
  const acceleration = el("bdi", "3 m/s²", question);
  acceleration.dir = "ltr";
  question.append(". احسب القوة.");
  const solution = el("p", "", solvedExample);
  solution.className = "mb-0 font-bold";
  const solutionText = el("bdi", "F = 10 × 3 = 30 N", solution);
  solutionText.dir = "ltr";

  const thirdLaw = section("٣. قانون نيوتن الثالث: الفعل ورد الفعل");
  el("p", "لكل فعل رد فعل مساوٍ له في المقدار ومضاد له في الاتجاه، وتؤثر القوتان في جسمين مختلفين.", thirdLaw);
  const actionExamples = el("div", "", thirdLaw);
  actionExamples.className = "grid grid-cols-1 gap-4 sm:grid-cols-2";
  const rocket = el("article", "", actionExamples);
  rocket.className = "rounded-xl border border-blue-200 bg-blue-50 p-5 text-center";
  el("span", "🚀", rocket).className = "block text-4xl";
  el("h3", "إطلاق الصاروخ", rocket);
  el("p", "يدفع الصاروخ الغازات إلى أسفل، فتدفعه الغازات إلى أعلى.", rocket);
  const walking = el("article", "", actionExamples);
  walking.className = "rounded-xl border border-teal-200 bg-teal-50 p-5 text-center";
  el("span", "🚶", walking).className = "block text-4xl";
  el("h3", "المشي على الأرض", walking);
  el("p", "تدفع القدم الأرض إلى الخلف، فتدفع الأرض الشخص إلى الأمام.", walking);

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [firstLaw, secondLaw, thirdLaw];
    (targets[step] || firstLaw).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary, main);
  renderLessonNavigation(i, main);
}

function renderInteractionForcesLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. ما هو نص قانون نيوتن الثالث؟",
      options: [
        { text: "لكل فعل رد فعل مساوٍ له في المقدار ومضاد له في الاتجاه", isCorrect: true },
        { text: "القوة المحصلة تساوي الكتلة مضروبة في التسارع", isCorrect: false },
        { text: "يبقى الجسم ساكناً دائماً", isCorrect: false }
      ],
      hint: "يصف القانون الثالث قوتين متساويتين ومتعاكستين تؤثران في جسمين مختلفين."
    },
    {
      title: "٢. عندما تدفع الحائط بيدك، هل تشعر بقوة؟",
      options: [
        { text: "نعم، الحائط يدفعني", isCorrect: true },
        { text: "لا، الحائط لا يؤثر في يدي", isCorrect: false },
        { text: "فقط إذا تحرك الحائط", isCorrect: false }
      ],
      hint: "يؤثر الحائط في يدك بقوة رد فعل."
    }
  ], main);

  const conceptSection = section("١. مفهوم القوى المتفاعلة");
  const conceptCard = el("article", "", conceptSection);
  conceptCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "تظهر القوى دائماً في أزواج متفاعلة: قوة تأثير يؤثر بها جسم في جسم آخر، وقوة رد فعل يؤثر بها الجسم الثاني في الأول. القوتان متساويتان في المقدار ومتضادتان في الاتجاه.", conceptCard);
  const interactionVisual = el("div", "", conceptCard);
  interactionVisual.className = "mt-4 flex flex-wrap items-center justify-center gap-4 rounded-xl bg-blue-50 p-5 text-center text-4xl";
  interactionVisual.dir = "ltr";
  el("span", "🦶", interactionVisual);
  el("span", "→", interactionVisual).className = "text-teal-700";
  el("span", "⚽", interactionVisual);
  el("span", "←", interactionVisual).className = "text-teal-700";
  el("span", "🦶", interactionVisual);
  const visualCaption = el("div", "", conceptCard);
  visualCaption.className = "mt-3 grid grid-cols-1 gap-2 text-center text-sm text-slate-600 sm:grid-cols-2";
  el("p", "تدفع القدم الكرة.", visualCaption);
  el("p", "وتدفع الكرة القدم.", visualCaption);

  const differentBodiesSection = section("٢. على جسمين مختلفين");
  const warning = el("aside", "", differentBodiesSection);
  warning.className = "rounded-xl border border-amber-300 bg-amber-50 p-5 text-amber-950";
  el("h3", "قاعدة هامة", warning).className = "mb-2 font-extrabold";
  el("p", "قوة الفعل ورد الفعل تؤثران على جسمين مختلفين، وليس على نفس الجسم، لذلك لا تلغيان بعضهما.", warning).className = "mb-0";

  const examplesSection = section("٣. أمثلة من الحياة اليومية");
  const examplesGrid = el("div", "", examplesSection);
  examplesGrid.className = "grid grid-cols-1 gap-4 md:grid-cols-3";
  const examples = [
    { icon: "🚶‍♂️", title: "المشي", text: "تدفع قدمك الأرض للخلف، والأرض تدفعك للأمام." },
    { icon: "🚀", title: "انطلاق الصاروخ", text: "يدفع الغاز للأسفل، والغاز يدفع الصاروخ للأعلى." },
    { icon: "🛶", title: "تجديف القارب", text: "يدفع المجداف الماء للخلف، والماء يدفع القارب للأمام." }
  ];
  examples.forEach(example => {
    const card = el("article", "", examplesGrid);
    card.className = "rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm";
    el("span", example.icon, card).className = "block text-4xl";
    el("h3", example.title, card).className = "mt-2 font-bold";
    el("p", example.text, card).className = "mb-0 text-slate-600";
  });

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [conceptSection, differentBodiesSection, examplesSection];
    (targets[step] || conceptSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary, main);
  renderLessonNavigation(i, main);
}

function renderVectorsLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. ما الفرق بين المسافة والإزاحة؟",
      options: [
        { text: "المسافة طول المسار، والإزاحة تغير الموضع مع اتجاه", isCorrect: true },
        { text: "المسافة لها اتجاه، والإزاحة لها مقدار فقط", isCorrect: false },
        { text: "لا فرق بينهما", isCorrect: false }
      ],
      hint: "الإزاحة كمية متجهة، أما المسافة فكمية قياسية."
    },
    {
      title: "٢. هل القوة كمية قياسية أم متجهة؟",
      options: [
        { text: "كمية قياسية", isCorrect: false },
        { text: "كمية متجهة", isCorrect: true },
        { text: "ليست كمية فيزيائية", isCorrect: false }
      ],
      hint: "للقوة مقدار واتجاه."
    }
  ], main);

  const comparisonSection = section("١. الكميات القياسية والمتجهة");
  const comparisonGrid = el("div", "", comparisonSection);
  comparisonGrid.className = "grid grid-cols-1 gap-4 md:grid-cols-2";
  const scalarCard = el("article", "", comparisonGrid);
  scalarCard.className = "rounded-xl border border-blue-200 bg-blue-50 p-5";
  el("h3", "الكمية القياسية", scalarCard);
  el("p", "لها مقدار فقط، ولا تحتاج إلى تحديد اتجاه.", scalarCard);
  el("p", "أمثلة: الكتلة، الزمن، والمسافة.", scalarCard).className = "mb-0 text-slate-600";
  const vectorCard = el("article", "", comparisonGrid);
  vectorCard.className = "rounded-xl border border-teal-200 bg-teal-50 p-5";
  el("h3", "الكمية المتجهة", vectorCard);
  el("p", "لها مقدار واتجاه، ويجب تحديد كليهما لوصفها.", vectorCard);
  el("p", "أمثلة: القوة، الإزاحة، والسرعة المتجهة.", vectorCard).className = "mb-0 text-slate-600";

  const representationSection = section("٢. تمثيل المتجه");
  el("p", "يمثل السهم المتجه بيانياً: طول السهم يبين المقدار، ورأس السهم يبين الاتجاه.", representationSection);
  const arrowVisual = el("div", "", representationSection);
  arrowVisual.className = "my-4 rounded-xl bg-slate-50 p-5 text-center text-4xl font-bold text-teal-700";
  arrowVisual.dir = "ltr";
  el("span", "0 ─────────▶", arrowVisual);
  const arrowLabels = el("div", "", representationSection);
  arrowLabels.className = "grid grid-cols-1 gap-2 text-center sm:grid-cols-2";
  el("p", "طول السهم: مقدار المتجه", arrowLabels);
  el("p", "رأس السهم: اتجاه المتجه", arrowLabels);
  const notation = el("p", "نرمز لمتجه القوة بـ ", representationSection);
  const forceVector = el("bdi", "F⃗", notation);
  forceVector.dir = "ltr";
  el("span", "، ولمتجه الإزاحة بـ ", notation);
  const displacementVector = el("bdi", "d⃗", notation);
  displacementVector.dir = "ltr";
  el("span", ".", notation);

  const additionSection = section("٣. جمع المتجهات في بعد واحد");
  const additionGrid = el("div", "", additionSection);
  additionGrid.className = "grid grid-cols-1 gap-4 md:grid-cols-2";
  const sameDirection = el("article", "", additionGrid);
  sameDirection.className = "rounded-xl border border-teal-200 bg-teal-50 p-5 text-center";
  el("h3", "المتجهان في الاتجاه نفسه", sameDirection);
  el("p", "نجمع المقدارين.", sameDirection);
  const sameEquation = el("bdi", "5 m → + 3 m → = 8 m →", sameDirection);
  sameEquation.dir = "ltr";
  sameEquation.className = "block text-2xl font-extrabold text-teal-800";
  const oppositeDirection = el("article", "", additionGrid);
  oppositeDirection.className = "rounded-xl border border-amber-200 bg-amber-50 p-5 text-center";
  el("h3", "المتجهان في اتجاهين متضادين", oppositeDirection);
  el("p", "نطرح المقدار الأصغر من الأكبر، ويكون الاتجاه نحو المتجه الأكبر.", oppositeDirection);
  const oppositeEquation = el("bdi", "5 m → + 3 m ← = 2 m →", oppositeDirection);
  oppositeEquation.dir = "ltr";
  oppositeEquation.className = "block text-2xl font-extrabold text-amber-800";

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [comparisonSection, representationSection, additionSection];
    (targets[step] || comparisonSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary, main);
  renderLessonNavigation(i, main);
}

function renderFrictionLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. إذا دفعنا صندوقاً على الأرض، هل يستمر في الحركة للأبد؟",
      options: [
        { text: "نعم، يستمر بالحركة للأبد", isCorrect: false },
        { text: "لا، يتوقف بسبب الاحتكاك", isCorrect: true },
        { text: "يتوقف بسبب زيادة كتلته", isCorrect: false }
      ],
      hint: "تؤثر قوة الاحتكاك عكس حركة الصندوق فتقلل سرعته حتى يتوقف."
    },
    {
      title: "٢. لماذا يصعب المشي على أرضية مبللة بالصابون؟",
      options: [
        { text: "لأن الاحتكاك قليل جداً", isCorrect: true },
        { text: "لأن وزن الجسم يزداد", isCorrect: false },
        { text: "لأن قوة الجاذبية تختفي", isCorrect: false }
      ],
      hint: "يقل تماسك القدم مع الأرض عندما تقل قوة الاحتكاك."
    }
  ], main);

  const conceptSection = section("١. مفهوم قوة الاحتكاك");
  const conceptCard = el("article", "", conceptSection);
  conceptCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "الاحتكاك قوة تنشأ بين سطحين متلامسين، وتقاوم حركة الجسم أو تمنع بدء حركته. يكون اتجاهها معاكساً لاتجاه الحركة أو الاتجاه المحتمل لها.", conceptCard);
  const forceVisual = el("div", "", conceptCard);
  forceVisual.className = "my-4 rounded-xl bg-slate-50 p-5";
  const arrowRow = el("div", "", forceVisual);
  arrowRow.className = "grid grid-cols-3 items-center text-center text-4xl font-extrabold";
  arrowRow.dir = "ltr";
  el("bdi", "←", arrowRow).dir = "ltr";
  el("span", "📦", arrowRow);
  el("bdi", "→", arrowRow).dir = "ltr";
  const arrowLabels = el("div", "", forceVisual);
  arrowLabels.className = "grid grid-cols-3 text-center text-sm font-bold";
  arrowLabels.dir = "ltr";
  el("span", "اتجاه الاحتكاك", arrowLabels).dir = "rtl";
  el("span", "", arrowLabels);
  el("span", "اتجاه الدفع والحركة", arrowLabels).dir = "rtl";
  el("p", "يشير السهم إلى اليسار إلى قوة الاحتكاك، بينما يشير السهم إلى اليمين إلى الدفع والحركة.", forceVisual).className = "mb-0 text-center text-slate-600";

  const typesSection = section("٢. أنواع الاحتكاك");
  const typesGrid = el("div", "", typesSection);
  typesGrid.className = "grid grid-cols-1 gap-4 md:grid-cols-2";
  const staticCard = el("article", "", typesGrid);
  staticCard.className = "rounded-xl border border-blue-200 bg-blue-50 p-5";
  el("h3", "الاحتكاك السكوني", staticCard);
  el("p", "يمنع الجسم الساكن من بدء الحركة، مثل دفع خزانة ثقيلة دون أن تتحرك.", staticCard);
  el("p", "Static Friction", staticCard).className = "mb-0 text-slate-600";
  const kineticCard = el("article", "", typesGrid);
  kineticCard.className = "rounded-xl border border-teal-200 bg-teal-50 p-5";
  el("h3", "الاحتكاك الحركي", kineticCard);
  el("p", "يقاوم حركة الجسم أثناء انزلاقه، مثل زحلقة صندوق على الأرض، ويكون عادة أقل من الاحتكاك السكوني.", kineticCard);
  el("p", "Kinetic Friction", kineticCard).className = "mb-0 text-slate-600";

  const factorsSection = section("٣. العوامل المؤثرة في الاحتكاك");
  const factorsGrid = el("div", "", factorsSection);
  factorsGrid.className = "grid grid-cols-1 gap-4 md:grid-cols-2";
  const surfaceCard = el("article", "", factorsGrid);
  surfaceCard.className = "rounded-xl border border-amber-200 bg-amber-50 p-5";
  el("h3", "نوع الأسطح", surfaceCard);
  el("p", "الأسطح الخشنة تنتج احتكاكاً أكبر، بينما الأسطح الملساء تنتج احتكاكاً أقل.", surfaceCard);
  const normalCard = el("article", "", factorsGrid);
  normalCard.className = "rounded-xl border border-indigo-200 bg-indigo-50 p-5";
  el("h3", "الضغط العمودي", normalCard);
  el("p", "كلما زاد وزن الجسم زادت قوة الضغط العمودي بين السطحين، فتزداد قوة الاحتكاك.", normalCard);

  const applicationsSection = section("٤. تطبيقات الاحتكاك");
  const applicationsGrid = el("div", "", applicationsSection);
  applicationsGrid.className = "grid grid-cols-1 gap-4 md:grid-cols-3";
  [
    { icon: "🚗", title: "إطارات السيارات", text: "نحتاج احتكاكاً عالياً بين الإطارات والطريق للمساعدة على الحركة والتوقف بأمان." },
    { icon: "⛸️", title: "التزحلق على الجليد", text: "يساعد الاحتكاك المنخفض على الانزلاق بسهولة فوق الجليد." },
    { icon: "🛢️", title: "زيت المحرك", text: "تقلل المواد المزيتة الاحتكاك بين الأجزاء المتحركة في المحرك." }
  ].forEach(example => {
    const card = el("article", "", applicationsGrid);
    card.className = "rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm";
    el("div", example.icon, card).className = "text-3xl";
    el("h3", example.title, card);
    el("p", example.text, card).className = "mb-0 text-slate-600";
  });

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [conceptSection, typesSection, applicationsSection];
    (targets[step] || conceptSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}

function renderForceMotion2DLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. ما هي مركبات المتجه؟",
      options: [
        { text: "أجزاؤه في اتجاه المحورين الأفقي والرأسي", isCorrect: true },
        { text: "مقداره من دون اتجاه", isCorrect: false },
        { text: "قوتان متساويتان ومتعاكستان", isCorrect: false }
      ],
      hint: "نحلل المتجه إلى مركبة أفقية على محور x ومركبة رأسية على محور y."
    },
    {
      title: "٢. ماذا يعني أن الجسم في حالة اتزان؟",
      options: [
        { text: "القوة المحصلة تساوي صفراً", isCorrect: true },
        { text: "تؤثر عليه قوة واحدة فقط", isCorrect: false },
        { text: "تتغير سرعته باستمرار", isCorrect: false }
      ],
      hint: "في الاتزان تساوي محصلة القوى صفراً في كل اتجاه."
    }
  ], main);

  const componentsSection = section("١. تحليل المتجه إلى مركباته");
  const componentsCard = el("article", "", componentsSection);
  componentsCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "يمكن تحليل القوة المائلة إلى مركبتين متعامدتين: مركبة أفقية على المحور x ومركبة رأسية على المحور y.", componentsCard);
  const componentVisual = el("div", "", componentsCard);
  componentVisual.className = "grid grid-cols-1 gap-4 text-center sm:grid-cols-3";
  [
    { symbol: "F ↗", label: "القوة المائلة" },
    { symbol: "Fₓ →", label: "المركبة الأفقية" },
    { symbol: "Fᵧ ↑", label: "المركبة الرأسية" }
  ].forEach(component => {
    const card = el("div", "", componentVisual);
    card.className = "rounded-xl bg-slate-50 p-4";
    const symbol = el("bdi", component.symbol, card);
    symbol.dir = "ltr";
    symbol.className = "block text-2xl font-extrabold text-teal-700";
    el("p", component.label, card).className = "mb-0 text-slate-600";
  });
  const formulas = el("div", "", componentsCard);
  formulas.className = "mt-4 flex flex-wrap justify-center gap-4 text-xl font-bold";
  const horizontalFormula = el("bdi", "Fₓ = F cos θ", formulas);
  horizontalFormula.dir = "ltr";
  const verticalFormula = el("bdi", "Fᵧ = F sin θ", formulas);
  verticalFormula.dir = "ltr";
  el("p", "حيث تقاس الزاوية θ من المحور الأفقي.", componentsCard).className = "mb-0 text-center text-slate-600";

  const equilibriumSection = section("٢. الاتزان في بعدين");
  const equilibriumCard = el("article", "", equilibriumSection);
  equilibriumCard.className = "rounded-xl border border-blue-200 bg-blue-50 p-5";
  el("p", "عند تعليق صندوق بحبلين مائلين، تتوازن المركبتان الأفقيتان للشد، وتوازن المركبتان الرأسيّتان للأعلى وزن الصندوق إلى الأسفل.", equilibriumCard);
  const ropeDiagram = el("div", "", equilibriumCard);
  ropeDiagram.className = "my-4 grid grid-cols-1 gap-2 rounded-xl bg-white p-5 text-center";
  ropeDiagram.dir = "ltr";
  const ropeRow = el("bdi", "T₁ ↖     ↗ T₂", ropeDiagram);
  ropeRow.dir = "ltr";
  ropeRow.className = "text-3xl font-extrabold text-blue-700";
  el("span", "📦", ropeDiagram).className = "text-4xl";
  const weightArrow = el("bdi", "W ↓", ropeDiagram);
  weightArrow.dir = "ltr";
  weightArrow.className = "text-2xl font-extrabold text-amber-700";
  const balanceEquations = el("div", "", equilibriumCard);
  balanceEquations.className = "flex flex-wrap justify-center gap-4 text-xl font-bold";
  const horizontalBalance = el("bdi", "∑Fₓ = 0", balanceEquations);
  horizontalBalance.dir = "ltr";
  const verticalBalance = el("bdi", "∑Fᵧ = 0", balanceEquations);
  verticalBalance.dir = "ltr";
  el("p", "يتزن الجسم عندما تساوي محصلة القوى الأفقية والرأسية صفراً.", equilibriumCard).className = "mb-0 mt-3 text-center";

  const applicationSection = section("٣. تطبيق: دفع جزازة العشب");
  const applicationCard = el("article", "", applicationSection);
  applicationCard.className = "rounded-xl border border-teal-200 bg-teal-50 p-5";
  const mowerVisual = el("div", "", applicationCard);
  mowerVisual.className = "my-3 flex flex-wrap items-center justify-center gap-5 rounded-xl bg-white p-5 text-4xl";
  mowerVisual.dir = "ltr";
  el("span", "🧑‍🌾", mowerVisual);
  const appliedForce = el("bdi", "F ↗", mowerVisual);
  appliedForce.dir = "ltr";
  appliedForce.className = "font-extrabold text-teal-700";
  el("span", "━━━━🛞", mowerVisual);
  const componentsCopy = el("div", "", applicationCard);
  componentsCopy.className = "grid grid-cols-1 gap-3 sm:grid-cols-2";
  el("p", "المركبة الأفقية تدفع الجزازة إلى الأمام.", componentsCopy);
  el("p", "إذا كان للقوة مركبة رأسية إلى أعلى، فإنها تقلل القوة العمودية عن وزن الجزازة.", componentsCopy);
  const normalEquation = el("bdi", "N = W − Fᵧ < W", applicationCard);
  normalEquation.dir = "ltr";
  normalEquation.className = "block text-center text-xl font-extrabold text-teal-800";

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [componentsSection, equilibriumSection, applicationSection];
    (targets[step] || componentsSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}

function renderProjectileMotionLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. إذا أسقطت كرة من يدك، ما القوة المؤثرة عليها؟",
      options: [
        { text: "قوة الجاذبية", isCorrect: true },
        { text: "قوة أفقية", isCorrect: false },
        { text: "قوة الاحتكاك السكوني", isCorrect: false }
      ],
      hint: "بإهمال مقاومة الهواء، تؤثر الجاذبية في الكرة إلى أسفل."
    },
    {
      title: "٢. هل تؤثر الجاذبية على الحركة الأفقية للجسم؟",
      options: [
        { text: "نعم، تؤثر في الحركة الأفقية والرأسية", isCorrect: false },
        { text: "لا، تؤثر فقط على الحركة الرأسية", isCorrect: true },
        { text: "لا توجد جاذبية أثناء الطيران", isCorrect: false }
      ],
      hint: "تؤثر الجاذبية رأسياً، بينما تبقى السرعة الأفقية ثابتة عند إهمال مقاومة الهواء."
    }
  ], main);

  const conceptSection = section("١. مفهوم حركة المقذوفات");
  const conceptCard = el("article", "", conceptSection);
  conceptCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "حركة المقذوفات هي حركة جسم يُقذف في الهواء بزاوية، ويتحرك في بعدين تحت تأثير الجاذبية فقط عند إهمال مقاومة الهواء.", conceptCard);
  const motionGrid = el("div", "", conceptCard);
  motionGrid.className = "grid grid-cols-1 gap-4 sm:grid-cols-2";
  const horizontalMotion = el("div", "", motionGrid);
  horizontalMotion.className = "rounded-xl border border-blue-200 bg-blue-50 p-4 text-center";
  el("h3", "الحركة الأفقية", horizontalMotion);
  el("p", "سرعة ثابتة لعدم وجود قوة أفقية محصلة.", horizontalMotion).className = "mb-0";
  const verticalMotion = el("div", "", motionGrid);
  verticalMotion.className = "rounded-xl border border-amber-200 bg-amber-50 p-4 text-center";
  el("h3", "الحركة الرأسية", verticalMotion);
  el("p", "تسارع ثابت نحو الأسفل بسبب الجاذبية.", verticalMotion).className = "mb-0";

  const independenceSection = section("٢. استقلالية الحركة الأفقية والرأسية");
  el("p", "إذا أُطلقت رصاصة أفقياً وأُسقطت كرة من الارتفاع نفسه في اللحظة نفسها، فإنهما تصلان إلى الأرض معاً عند إهمال مقاومة الهواء؛ فالحركة الرأسية مستقلة عن الأفقية.", independenceSection);
  const diagramCard = el("article", "", independenceSection);
  diagramCard.className = "rounded-xl border border-teal-200 bg-teal-50 p-4";
  const svgNamespace = "http://www.w3.org/2000/svg";
  const diagram = document.createElementNS(svgNamespace, "svg");
  diagram.setAttribute("viewBox", "0 0 360 210");
  diagram.setAttribute("role", "img");
  diagram.setAttribute("aria-label", "مسار قطع مكافئ مع خطوط متقطعة توضح المركبتين الأفقية والرأسية");
  diagram.setAttribute("class", "mx-auto block w-full max-w-xl");
  diagram.setAttribute("direction", "ltr");
  const diagramTitle = document.createElementNS(svgNamespace, "title");
  diagramTitle.textContent = "استقلالية الحركة الأفقية والرأسية";
  diagram.appendChild(diagramTitle);
  const definitions = document.createElementNS(svgNamespace, "defs");
  const marker = document.createElementNS(svgNamespace, "marker");
  marker.setAttribute("id", "projectile-axis-arrow");
  marker.setAttribute("markerWidth", "8");
  marker.setAttribute("markerHeight", "8");
  marker.setAttribute("refX", "7");
  marker.setAttribute("refY", "4");
  marker.setAttribute("orient", "auto");
  const arrowHead = document.createElementNS(svgNamespace, "path");
  arrowHead.setAttribute("d", "M0,0 L8,4 L0,8 Z");
  arrowHead.setAttribute("fill", "#475569");
  marker.appendChild(arrowHead);
  definitions.appendChild(marker);
  diagram.appendChild(definitions);
  const addLine = (x1, y1, x2, y2, stroke, dashed) => {
    const line = document.createElementNS(svgNamespace, "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    line.setAttribute("stroke", stroke);
    line.setAttribute("stroke-width", dashed ? "2" : "2.5");
    if (dashed) line.setAttribute("stroke-dasharray", "5 5");
    else line.setAttribute("marker-end", "url(#projectile-axis-arrow)");
    diagram.appendChild(line);
  };
  addLine(30, 180, 335, 180, "#475569", false);
  addLine(30, 180, 30, 25, "#475569", false);
  addLine(30, 105, 110, 105, "#2563eb", true);
  addLine(110, 105, 110, 180, "#dc2626", true);
  addLine(30, 85, 180, 85, "#2563eb", true);
  addLine(180, 85, 180, 180, "#dc2626", true);
  addLine(110, 105, 250, 105, "#2563eb", true);
  addLine(250, 105, 250, 180, "#dc2626", true);
  const trajectory = document.createElementNS(svgNamespace, "path");
  trajectory.setAttribute("d", "M40 165 Q180 5 320 165");
  trajectory.setAttribute("fill", "none");
  trajectory.setAttribute("stroke", "#0f766e");
  trajectory.setAttribute("stroke-width", "4");
  diagram.appendChild(trajectory);
  const axisLabel = (label, x, y) => {
    const text = document.createElementNS(svgNamespace, "text");
    text.textContent = label;
    text.setAttribute("x", String(x));
    text.setAttribute("y", String(y));
    text.setAttribute("fill", "#334155");
    text.setAttribute("font-size", "16");
    text.setAttribute("direction", "ltr");
    diagram.appendChild(text);
  };
  axisLabel("x", 342, 185);
  axisLabel("y", 20, 20);
  diagramCard.appendChild(diagram);
  el("p", "يمثل المنحنى المسار، وتوضح الخطوط المتقطعة المركبتين الأفقية والرأسية عند أزمنة مختلفة.", diagramCard).className = "mb-0 text-center text-slate-600";

  const equationsSection = section("٣. معادلات حركة المقذوفات");
  el("p", "نهمل مقاومة الهواء، لذلك لا يوجد تسارع أفقي، بينما تتغير السرعة الرأسية بفعل الجاذبية.", equationsSection);
  const equationsCard = el("div", "", equationsSection);
  equationsCard.className = "grid grid-cols-1 gap-4 sm:grid-cols-2";
  const horizontalEquation = el("div", "", equationsCard);
  horizontalEquation.className = "rounded-xl border border-blue-200 bg-blue-50 p-5 text-center";
  el("p", "أفقياً: السرعة ثابتة", horizontalEquation);
  const horizontalFormula = el("bdi", "vₓ = v₀ₓ", horizontalEquation);
  horizontalFormula.dir = "ltr";
  horizontalFormula.className = "block text-2xl font-extrabold text-blue-800";
  const verticalEquation = el("div", "", equationsCard);
  verticalEquation.className = "rounded-xl border border-amber-200 bg-amber-50 p-5 text-center";
  el("p", "رأسياً: السرعة تتغير مع الزمن", verticalEquation);
  const verticalFormula = el("bdi", "vᵧ = v₀ᵧ − gt", verticalEquation);
  verticalFormula.dir = "ltr";
  verticalFormula.className = "block text-2xl font-extrabold text-amber-800";

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [conceptSection, independenceSection, equationsSection];
    (targets[step] || conceptSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}

function renderCircularMotionLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. إذا تحركت سيارة بسرعة ثابتة في طريق مستقيم، هل يوجد تسارع؟",
      options: [
        { text: "لا، لأن مقدار السرعة واتجاهها لا يتغيران", isCorrect: true },
        { text: "نعم، لأن مقدار السرعة ثابت", isCorrect: false },
        { text: "نعم، لأن السيارة تتحرك", isCorrect: false }
      ],
      hint: "يحدث التسارع عندما يتغير مقدار السرعة أو اتجاهها."
    },
    {
      title: "٢. ماذا يحدث لاتجاه حركة جسم يتحرك في دائرة؟",
      options: [
        { text: "يبقى ثابتاً", isCorrect: false },
        { text: "يتغير باستمرار", isCorrect: true },
        { text: "يتغير مرة واحدة فقط", isCorrect: false }
      ],
      hint: "يتغير اتجاه السرعة المتجهة باستمرار لأن اتجاه المماس للدائرة يتغير."
    }
  ], main);

  const conceptSection = section("١. مفهوم الحركة الدائرية المنتظمة");
  const conceptCard = el("article", "", conceptSection);
  conceptCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "هي حركة جسم في مسار دائري مع ثبات مقدار سرعته. لكن السرعة المتجهة لا تبقى ثابتة، لأن اتجاهها يتغير باستمرار أثناء الدوران.", conceptCard);
  const speedGrid = el("div", "", conceptCard);
  speedGrid.className = "grid grid-cols-1 gap-4 sm:grid-cols-2";
  const speedCard = el("div", "", speedGrid);
  speedCard.className = "rounded-xl border border-teal-200 bg-teal-50 p-4";
  el("h3", "مقدار السرعة (Speed)", speedCard);
  el("p", "يبقى ثابتاً في الحركة الدائرية المنتظمة.", speedCard).className = "mb-0";
  const velocityCard = el("div", "", speedGrid);
  velocityCard.className = "rounded-xl border border-amber-200 bg-amber-50 p-4";
  el("h3", "السرعة المتجهة (Velocity)", velocityCard);
  el("p", "يتغير اتجاهها باستمرار، لذلك يتسارع الجسم حتى لو بقي مقدار السرعة ثابتاً.", velocityCard).className = "mb-0";

  const diagramSection = section("٢. السرعة والتسارع في المسار الدائري");
  el("p", "تكون السرعة المماسية عمودية على نصف القطر، بينما يتجه التسارع المركزي والقوة الجاذبة المركزية نحو مركز الدائرة.", diagramSection);
  const diagramCard = el("article", "", diagramSection);
  diagramCard.className = "rounded-xl border border-blue-200 bg-blue-50 p-4";
  const svgNamespace = "http://www.w3.org/2000/svg";
  const diagram = document.createElementNS(svgNamespace, "svg");
  diagram.setAttribute("viewBox", "0 0 360 230");
  diagram.setAttribute("role", "img");
  diagram.setAttribute("aria-label", "جسم على مسار دائري، سرعته مماسية والتسارع والقوة يتجهان نحو المركز");
  diagram.setAttribute("class", "mx-auto block w-full max-w-md");
  diagram.setAttribute("direction", "ltr");
  const diagramTitle = document.createElementNS(svgNamespace, "title");
  diagramTitle.textContent = "اتجاه السرعة المماسية والتسارع المركزي";
  diagram.appendChild(diagramTitle);
  const definitions = document.createElementNS(svgNamespace, "defs");
  const addArrowMarker = (id, color) => {
    const marker = document.createElementNS(svgNamespace, "marker");
    marker.setAttribute("id", id);
    marker.setAttribute("markerWidth", "8");
    marker.setAttribute("markerHeight", "8");
    marker.setAttribute("refX", "7");
    marker.setAttribute("refY", "4");
    marker.setAttribute("orient", "auto");
    const arrowHead = document.createElementNS(svgNamespace, "path");
    arrowHead.setAttribute("d", "M0,0 L8,4 L0,8 Z");
    arrowHead.setAttribute("fill", color);
    marker.appendChild(arrowHead);
    definitions.appendChild(marker);
  };
  addArrowMarker("circular-velocity-arrow", "#0f766e");
  addArrowMarker("circular-center-arrow", "#dc2626");
  diagram.appendChild(definitions);
  const circle = document.createElementNS(svgNamespace, "circle");
  circle.setAttribute("cx", "180");
  circle.setAttribute("cy", "120");
  circle.setAttribute("r", "70");
  circle.setAttribute("fill", "#ffffff");
  circle.setAttribute("stroke", "#2563eb");
  circle.setAttribute("stroke-width", "4");
  diagram.appendChild(circle);
  const addLine = (x1, y1, x2, y2, stroke, dashed, markerId) => {
    const line = document.createElementNS(svgNamespace, "line");
    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    line.setAttribute("stroke", stroke);
    line.setAttribute("stroke-width", "3");
    if (dashed) line.setAttribute("stroke-dasharray", "5 5");
    else line.setAttribute("marker-end", `url(#${markerId})`);
    diagram.appendChild(line);
  };
  addLine(180, 120, 180, 50, "#64748b", true);
  addLine(189, 50, 270, 50, "#0f766e", false, "circular-velocity-arrow");
  addLine(180, 60, 180, 105, "#dc2626", false, "circular-center-arrow");
  const center = document.createElementNS(svgNamespace, "circle");
  center.setAttribute("cx", "180");
  center.setAttribute("cy", "120");
  center.setAttribute("r", "5");
  center.setAttribute("fill", "#1e293b");
  diagram.appendChild(center);
  const object = document.createElementNS(svgNamespace, "circle");
  object.setAttribute("cx", "180");
  object.setAttribute("cy", "50");
  object.setAttribute("r", "10");
  object.setAttribute("fill", "#0f766e");
  diagram.appendChild(object);
  const addLabel = (label, x, y, color) => {
    const text = document.createElementNS(svgNamespace, "text");
    text.textContent = label;
    text.setAttribute("x", String(x));
    text.setAttribute("y", String(y));
    text.setAttribute("fill", color);
    text.setAttribute("font-size", "16");
    text.setAttribute("font-weight", "700");
    text.setAttribute("direction", "ltr");
    diagram.appendChild(text);
  };
  addLabel("r", 155, 92, "#475569");
  addLabel("v", 245, 42, "#0f766e");
  addLabel("a_c, F_c", 192, 88, "#b91c1c");
  diagramCard.appendChild(diagram);
  const variableNote = el("p", "", diagramCard);
  variableNote.className = "mb-0 text-center text-slate-600";
  const velocityVariable = el("bdi", "v", variableNote);
  velocityVariable.dir = "ltr";
  el("span", " مماسية، و", variableNote);
  const accelerationVariable = el("bdi", "a_c", variableNote);
  accelerationVariable.dir = "ltr";
  el("span", " و", variableNote);
  const forceVariable = el("bdi", "F_c", variableNote);
  forceVariable.dir = "ltr";
  el("span", " يتجهان نحو مركز الدائرة.", variableNote);

  const examplesSection = section("٣. أمثلة على الحركة الدائرية المنتظمة");
  const examplesGrid = el("div", "", examplesSection);
  examplesGrid.className = "grid grid-cols-1 gap-4 md:grid-cols-3";
  [
    { icon: "🎡", title: "العجلة الدوارة", text: "تتحرك المقاعد في مسارات دائرية حول مركز العجلة." },
    { icon: "🌍", title: "الأقمار الصناعية", text: "يدور القمر الصناعي حول الأرض في مسار دائري أو قريب من الدائري." },
    { icon: "🚗", title: "سيارة في منعطف", text: "يوفر الاحتكاك بين الإطارات والطريق القوة المتجهة نحو مركز المنعطف." }
  ].forEach(example => {
    const card = el("article", "", examplesGrid);
    card.className = "rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm";
    el("div", example.icon, card).className = "text-3xl";
    el("h3", example.title, card);
    el("p", example.text, card).className = "mb-0 text-slate-600";
  });

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [conceptSection, diagramSection, examplesSection];
    (targets[step] || conceptSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}

function renderRelativeVelocityLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. إذا كنت جالساً في سيارة متحركة، كيف تبدو الأشجار خارج السيارة؟",
      options: [
        { text: "متحركة إلى الخلف", isCorrect: true },
        { text: "ساكنة دائماً", isCorrect: false },
        { text: "تتحرك مع السيارة بالسرعة نفسها", isCorrect: false }
      ],
      hint: "تبدو الأشجار متحركة بالنسبة إليك لأن موضعها يتغير بالنسبة إلى إطار السيارة."
    },
    {
      title: "٢. ما الفرق بين السرعة القياسية والسرعة المتجهة؟",
      options: [
        { text: "السرعة المتجهة تهتم بالمقدار والاتجاه", isCorrect: true },
        { text: "السرعة القياسية تهتم بالاتجاه فقط", isCorrect: false },
        { text: "لا يوجد فرق بينهما", isCorrect: false }
      ],
      hint: "تتضمن السرعة المتجهة اتجاه الحركة، بينما تصف السرعة القياسية المقدار فقط."
    }
  ], main);

  const referenceSection = section("١. الإطار المرجعي والحركة النسبية");
  const referenceCard = el("article", "", referenceSection);
  referenceCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "الإطار المرجعي هو النظام الذي نستخدمه لملاحظة حركة الأجسام وقياسها. لذلك تعتمد إجابة سؤال «هل الجسم متحرك؟» على المراقب الذي نصف الحركة بالنسبة إليه.", referenceCard);
  const referenceGrid = el("div", "", referenceCard);
  referenceGrid.className = "grid grid-cols-1 gap-4 sm:grid-cols-2";
  const passengerCard = el("div", "", referenceGrid);
  passengerCard.className = "rounded-xl border border-teal-200 bg-teal-50 p-4";
  el("h3", "🚌 بالنسبة إلى راكب آخر", passengerCard);
  el("p", "يبدو الراكب الجالس ساكناً بالنسبة إلى راكب يجلس بجانبه في الحافلة.", passengerCard).className = "mb-0";
  const sidewalkCard = el("div", "", referenceGrid);
  sidewalkCard.className = "rounded-xl border border-amber-200 bg-amber-50 p-4";
  el("h3", "🚶 بالنسبة إلى شخص على الرصيف", sidewalkCard);
  el("p", "يبدو الراكب متحركاً لأن موضع الحافلة يتغير بالنسبة إلى الرصيف.", sidewalkCard).className = "mb-0";

  const renderVelocityCase = (title, description, firstSpeed, firstDirection, secondSpeed, secondDirection, formula, example, color) => {
    const caseSection = section(title);
    el("p", description, caseSection);
    const card = el("article", "", caseSection);
    card.className = color === "blue"
      ? "rounded-xl border border-blue-200 bg-blue-50 p-5 text-center"
      : "rounded-xl border border-amber-200 bg-amber-50 p-5 text-center";
    const cars = el("div", "", card);
    cars.dir = "ltr";
    cars.className = "grid grid-cols-1 gap-3 sm:grid-cols-2";
    const firstCar = el("div", `🚙 A: ${firstSpeed} km/h ${firstDirection}`, cars);
    firstCar.dir = "ltr";
    firstCar.className = "rounded-lg bg-white p-3 font-bold text-slate-800";
    const secondCar = el("div", `🚗 B: ${secondSpeed} km/h ${secondDirection}`, cars);
    secondCar.dir = "ltr";
    secondCar.className = "rounded-lg bg-white p-3 font-bold text-slate-800";
    const formulaLine = el("bdi", formula, card);
    formulaLine.dir = "ltr";
    formulaLine.className = "my-4 block text-2xl font-extrabold text-blue-800";
    const exampleLine = el("bdi", example, card);
    exampleLine.dir = "ltr";
    exampleLine.className = "block text-xl font-bold text-teal-800";
    return caseSection;
  };

  const sameDirectionSection = renderVelocityCase(
    "٢. السرعتان في الاتجاه نفسه",
    "عندما يتحرك الجسمان في الاتجاه نفسه، نحسب مقدار السرعة النسبية بطرح السرعتين.",
    90,
    "→",
    70,
    "→",
    "v_rel = v_1 − v_2",
    "v_rel = 90 − 70 = 20 km/h",
    "blue"
  );
  const oppositeDirectionSection = renderVelocityCase(
    "٣. السرعتان في اتجاهين متعاكسين",
    "عندما يقترب الجسمان أحدهما من الآخر، نحسب مقدار السرعة النسبية بجمع السرعتين.",
    60,
    "→",
    40,
    "←",
    "v_rel = v_1 + v_2",
    "v_rel = 60 + 40 = 100 km/h",
    "amber"
  );

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [referenceSection, sameDirectionSection, oppositeDirectionSection];
    (targets[step] || referenceSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}

function renderGravitationLesson(i, L) {
  const main = $("lesson");
  interactivePrerequisite([
    {
      title: "١. لماذا تسقط التفاحة نحو الأرض؟",
      options: [
        { text: "بسبب قوة الجاذبية", isCorrect: true },
        { text: "بسبب قوة مغناطيسية", isCorrect: false },
        { text: "لأن كتلتها تساوي كتلة الأرض", isCorrect: false }
      ],
      hint: "تجذب الأرض التفاحة بقوة الجاذبية."
    },
    {
      title: "٢. هل تنجذب الأرض نحو التفاحة أيضاً؟",
      options: [
        { text: "نعم، بقوة مساوية ومعاكسة", isCorrect: true },
        { text: "لا، التفاحة وحدها تنجذب", isCorrect: false },
        { text: "نعم، لكن بقوة أكبر دائماً", isCorrect: false }
      ],
      hint: "وفق قانون نيوتن الثالث، تؤثر الأجسام المتفاعلة بقوتين متساويتين مقداراً ومتعاكستين اتجاهاً."
    }
  ], main);

  const conceptSection = section("١. مفهوم الجاذبية");
  const conceptCard = el("article", "", conceptSection);
  conceptCard.className = "rounded-xl border border-slate-200 bg-white p-5 shadow-sm";
  el("p", "الجاذبية قوة تجاذب عامة تنشأ بين أي جسمين لهما كتلة. لذلك تجذب الأرض القمر، كما تجذب الشمس الأرض.", conceptCard);
  const gravityExamples = el("div", "", conceptCard);
  gravityExamples.className = "grid grid-cols-1 gap-4 sm:grid-cols-2";
  [
    { icon: "🌍", title: "الأرض والقمر", text: "تجذب الأرض القمر وتحافظ الجاذبية على حركته حولها." },
    { icon: "☀️", title: "الشمس والأرض", text: "تجذب الشمس الأرض وتؤثر في حركتها حول الشمس." }
  ].forEach(example => {
    const card = el("article", "", gravityExamples);
    card.className = "rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-center";
    el("div", example.icon, card).className = "text-3xl";
    el("h3", example.title, card);
    el("p", example.text, card).className = "mb-0 text-slate-600";
  });

  const lawSection = section("٢. قانون الجذب العام لنيوتن");
  el("p", "تزداد قوة الجاذبية بزيادة الكتلتين، وتقل بزيادة المسافة بين مركزي الجسمين.", lawSection);
  const formulaCard = el("article", "", lawSection);
  formulaCard.className = "rounded-xl border border-violet-200 bg-violet-50 p-5 text-center";
  const formula = el("bdi", "F = G (m₁ × m₂) / r²", formulaCard);
  formula.dir = "ltr";
  formula.className = "block text-3xl font-extrabold text-violet-900";
  const legend = el("div", "", formulaCard);
  legend.className = "mt-5 overflow-x-auto";
  const table = el("table", "", legend);
  table.className = "w-full border-collapse text-right";
  const head = el("thead", "", table);
  const headerRow = el("tr", "", head);
  el("th", "الرمز", headerRow).scope = "col";
  el("th", "المعنى والوحدة", headerRow).scope = "col";
  const body = el("tbody", "", table);
  [
    { symbol: "F", meaning: "قوة الجاذبية، وتقاس بالنيوتن (N)." },
    { symbol: "G", meaning: "ثابت الجذب العام." },
    { symbol: "m₁ ، m₂", meaning: "كتلتا الجسمين، وتقاسان بالكيلوجرام (kg)." },
    { symbol: "r", meaning: "المسافة بين مركزي الجسمين، وتقاس بالمتر (m)." }
  ].forEach(item => {
    const row = el("tr", "", body);
    const symbolCell = el("th", item.symbol, row);
    symbolCell.scope = "row";
    symbolCell.dir = "ltr";
    el("td", item.meaning, row);
  });

  const comparisonSection = section("٣. الكتلة والوزن");
  const comparisonGrid = el("div", "", comparisonSection);
  comparisonGrid.className = "grid grid-cols-1 gap-4 sm:grid-cols-2";
  const massCard = el("article", "", comparisonGrid);
  massCard.className = "rounded-xl border border-blue-200 bg-blue-50 p-5";
  el("h3", "الكتلة (Mass)", massCard);
  el("p", "مقدار ما يحتويه الجسم من مادة. تبقى ثابتة بتغير المكان وتقاس بالكيلوجرام (kg).", massCard).className = "mb-0";
  const weightCard = el("article", "", comparisonGrid);
  weightCard.className = "rounded-xl border border-amber-200 bg-amber-50 p-5";
  el("h3", "الوزن (Weight)", weightCard);
  el("p", "قوة جذب الأرض للجسم. تتغير بتغير الجاذبية وتقاس بالنيوتن (N)، لذلك يكون وزن الجسم على القمر أقل.", weightCard).className = "mb-0";

  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [lawSection, comparisonSection, comparisonSection];
    (targets[step] || conceptSection).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}

function renderScienceLesson(i, L) {
  const main = $("lesson");
  L = {
    ...L,
    summary: [
      "العلم معرفة منظمة لفهم الظواهر، وينشأ من تفاعل الكون والعقل البشري.",
      "تُختبر القضايا التجريبية بالملاحظة والتجربة، بينما تعتمد القضايا التحليلية على العقل والمنطق.",
      "تدرس الفيزياء المادة والمجالات والطاقات المرتبطة بحركتها، وتستخدم الرياضيات لتمثيل العلاقات.",
      "تنتقل الطريقة العلمية من طرح الأسئلة والفرضيات إلى التجربة وتسجيل النتائج وتحليلها."
    ],
    quiz: [
      {
        question: "ما المقصود بالعلم اصطلاحاً؟",
        options: ["المعرفة المنظمة للجهل", "مجموعة من القوانين الرياضية فقط", "معلومات لا تحتاج إلى تنظيم"],
        answer: 0,
        step: 0,
        why: "العلم اصطلاحاً هو المعرفة المنظمة للجهل، أو إدراك الشيء على حقيقته إدراكاً جازماً."
      },
      {
        question: "ما العنصران اللذان يتفاعلان لتكوين المعرفة؟",
        options: ["المادة والطاقة", "الكون والعقل البشري", "الفرضية والتجربة"],
        answer: 1,
        step: 0,
        why: "يتفاعل الكون مع العقل البشري لتنشأ المعرفة."
      },
      {
        question: "كيف نتحقق من القضايا التجريبية؟",
        options: ["بالمنطق وحده", "بالملاحظة والتجربة", "بالتعريفات فقط"],
        answer: 1,
        step: 0,
        why: "القضايا التجريبية تتطلب المطابقة والاختبار بالملاحظة أو التجربة."
      },
      {
        question: "ماذا تدرس الفيزياء وفق تعريف الدرس؟",
        options: ["المادة والمجالات والطاقات المرتبطة بها وحركتها", "العقل البشري وحده", "خطوات المنهج العلمي فقط"],
        answer: 0,
        step: 1,
        why: "تدرس الفيزياء المادة والمجالات المؤثرة عليها والطاقات المرتبطة بالمادة وحركتها."
      },
      {
        question: "ما الترتيب الصحيح لخطوات الطريقة العلمية في الدرس؟",
        options: [
          "طرح الأسئلة، وضع الفرضيات، تصميم التجارب، تسجيل النتائج، تحليل النتائج",
          "تصميم التجارب، تحليل النتائج، طرح الأسئلة، تسجيل النتائج، وضع الفرضيات",
          "تسجيل النتائج، طرح الأسئلة، تصميم التجارب، تحليلها، وضع الفرضيات"
        ],
        answer: 0,
        step: 3,
        why: "نبدأ بطرح الأسئلة، ثم نضع الفرضيات، ونصمم التجارب، ونسجل النتائج، ثم نحللها."
      }
    ],
    vocabulary: [
      ...(L.vocabulary || []).filter(term => term.en !== "Matter" && term.en !== "Experiment"),
      { en: "Matter", ar: "المادة", partOfSpeech: "اسم" },
      { en: "Experiment", ar: "التجربة", partOfSpeech: "اسم" }
    ]
  };
  LESSONS[i] = L;

  const objectives = el("section", "", main);
  objectives.classList.add("lesson-intro");
  el("h2", "أهداف الدرس", objectives);
  [
    { title: "طبيعة العلم والمعرفة", objectives: L.objectives.slice(0, 4) },
    { title: "الفيزياء وتمثيل العلاقات", objectives: L.objectives.slice(4, 9) },
    { title: "تطبيقات الفيزياء والطريقة العلمية", objectives: L.objectives.slice(9, 12) }
  ].forEach((theme, index) => {
    const disclosure = el("details", "", objectives);
    disclosure.className = "objective-theme";
    const summary = el("summary", theme.title, disclosure);
    const list = el("ol", "", disclosure);
    list.id = `lesson-objectives-${index + 1}`;
    list.className = "objectives-list";
    summary.setAttribute("aria-controls", list.id);
    theme.objectives.forEach(objective => el("li", objective, list));
  });

  const knowledge = section("1. مفهوم العلم وأساسيات المنهج العلمي");
  knowledge.innerHTML += '<p>يعتمد العلم على فهم منظم للحقيقة، وينشأ من تفاعل الكون والعقل البشري، ثم تُختبر أفكاره وتُصاغ في صورة قوانين.</p><div class="science-infographic" aria-label="ملخص مفهوم العلم وأساسيات المنهج العلمي"><article class="infographic-card infographic-card--orange"><header class="infographic-header infographic-header--orange"><span class="infographic-header-icon" aria-hidden="true">⚖️</span><h3>تصنيف القضايا والمنهج العلمي</h3></header><div class="infographic-body"><div class="infographic-subgrid"><div class="infographic-item"><h4>🧠 قضايا تحليلية</h4><p>تعتمد على أحكام العقل والمنطق.</p></div><div class="infographic-item"><h4>🔬 قضايا تجريبية</h4><p>تتطلب المطابقة والاختبار بالتجربة.</p></div></div></div></article><article class="infographic-card infographic-card--blue"><header class="infographic-header infographic-header--blue"><span class="infographic-header-icon" aria-hidden="true">📘</span><h3>مفهوم العلم ومكونات المعرفة</h3></header><div class="infographic-body"><div class="infographic-subgrid"><div class="infographic-item"><h4>📖 لغةً</h4><p>الإدراك الجازم للحقيقة.</p></div><div class="infographic-item"><h4>🕸️ اصطلاحاً</h4><p>المعرفة المنظمة للجهل.</p></div></div></div></article><article class="infographic-card infographic-card--green"><header class="infographic-header infographic-header--green"><span class="infographic-header-icon" aria-hidden="true">🌿</span><h3>عنصرا المعرفة المنطقية</h3></header><div class="infographic-body"><div class="infographic-subgrid"><div class="infographic-item"><h4>🌌 الكون</h4><p>بظواهره وطاقته.</p></div><div class="infographic-item"><h4>⚙️ العقل البشري</h4><p>المحلل والمستقيم.</p></div></div><div class="infographic-interaction" aria-label="تفاعل الكون والعقل البشري"><span>الكون</span><span class="interaction-arrow" aria-hidden="true">↔</span><span>تفاعل</span><span class="interaction-arrow" aria-hidden="true">↔</span><span>العقل البشري</span></div></div></article><article class="infographic-card infographic-card--purple"><header class="infographic-header infographic-header--purple"><span class="infographic-header-icon" aria-hidden="true">🧭</span><h3>مسار صياغة القوانين</h3></header><div class="infographic-body"><ol class="law-flow"><li class="law-flow-step"><span class="law-flow-icon" aria-hidden="true">🔭</span><strong>جمع الملاحظات والتجارب</strong></li><li class="law-flow-arrow" aria-hidden="true">←</li><li class="law-flow-step"><span class="law-flow-icon" aria-hidden="true">📊</span><strong>تحليلها</strong></li><li class="law-flow-arrow" aria-hidden="true">←</li><li class="law-flow-step"><span class="law-flow-icon" aria-hidden="true">📜</span><strong>وضع قوانين ومعادلات عامة</strong></li></ol></div></article></div>';
  const overviewCards = Array.from(knowledge.querySelectorAll(".infographic-card"));
  const overviewMedia = window.matchMedia("(max-width: 699px)");
  overviewCards.forEach((card, index) => {
    const header = card.querySelector(".infographic-header");
    const body = card.querySelector(".infographic-body");
    body.id = `science-overview-${index + 1}`;
    el("span", "⌄", header).className = "infographic-toggle-icon";
    header.lastElementChild.setAttribute("aria-hidden", "true");
    header.addEventListener("click", () => {
      if (!overviewMedia.matches) return;
      const expanded = body.hidden;
      body.hidden = !expanded;
      card.dataset.mobileExpanded = String(expanded);
      header.setAttribute("aria-expanded", String(expanded));
    });
    header.addEventListener("keydown", event => {
      if (!overviewMedia.matches || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      header.click();
    });
  });
  function syncOverviewCards() {
    const isMobile = overviewMedia.matches;
    overviewCards.forEach(card => {
      const header = card.querySelector(".infographic-header");
      const body = card.querySelector(".infographic-body");
      if (isMobile) {
        const expanded = card.dataset.mobileExpanded === "true";
        header.setAttribute("role", "button");
        header.setAttribute("tabindex", "0");
        header.setAttribute("aria-controls", body.id);
        header.setAttribute("aria-expanded", String(expanded));
        body.hidden = !expanded;
      } else {
        header.removeAttribute("role");
        header.removeAttribute("tabindex");
        header.removeAttribute("aria-controls");
        header.removeAttribute("aria-expanded");
        body.hidden = false;
      }
    });
  }
  syncOverviewCards();
  if (overviewMedia.addEventListener) overviewMedia.addEventListener("change", syncOverviewCards);
  else overviewMedia.addListener(syncOverviewCards);

  function addSymbolUnitTable(parent, captionText, rows) {
    const wrapper = el("div", "", parent);
    wrapper.className = "symbol-unit-table-wrap";
    const table = el("table", "", wrapper);
    table.className = "symbol-unit-table";
    el("caption", captionText, table);
    const head = el("thead", "", table);
    const headerRow = el("tr", "", head);
    ["المعادلة", "الرمز", "الكمية", "الوحدة"].forEach(label => {
      const cell = el("th", label, headerRow);
      cell.scope = "col";
    });
    const body = el("tbody", "", table);
    rows.forEach(row => {
      const tableRow = el("tr", "", body);
      const equation = el("td", "", tableRow);
      const equationText = el("bdi", row.equation, equation);
      equationText.dir = "ltr";
      const symbol = el("td", "", tableRow);
      const symbolText = el("bdi", row.symbol, symbol);
      symbolText.dir = "ltr";
      el("td", row.quantity, tableRow);
      const unit = el("td", "", tableRow);
      const unitText = el("bdi", row.unit, unit);
      unitText.dir = "ltr";
    });
  }

  const scienceDefinition = el("blockquote", "العلم اصطلاحاً: المعرفة المنظمة للجهل، أو إدراك الشيء على حقيقته إدراكاً جازماً.", knowledge);
  scienceDefinition.className = "science-definition";
  knowledge.insertBefore(scienceDefinition, knowledge.children[1]);
  const classificationTitle = el("h3", "نشاط: صنّف القضايا", knowledge);
  classificationTitle.style.marginTop = "22px";
  el("p", "اسحب العبارة إلى الفئة المناسبة، أو استخدم أزرار التصنيف. يمكنك إعادة المحاولة إذا أخطأت.", knowledge).className = "activity-note";
  const board = el("div", "", knowledge);
  board.className = "classification-board";
  const categories = [
    { key: "analytical", title: "قضايا تحليلية", hint: "تعتمد على المنطق والتعريفات" },
    { key: "empirical", title: "قضايا تجريبية", hint: "تُختبر بالملاحظة أو التجربة" }
  ];
  const zones = {};
  categories.forEach(category => {
    const zone = el("div", "", board);
    zone.className = "classification-zone";
    zone.dataset.category = category.key;
    zone.setAttribute("role", "region");
    zone.setAttribute("aria-label", category.title);
    el("h3", category.title, zone);
    el("p", category.hint, zone).className = "activity-note";
    const items = el("div", "", zone);
    items.className = "classification-items";
    zone.addEventListener("dragover", event => {
      event.preventDefault();
      zone.classList.add("is-over");
    });
    zone.addEventListener("dragleave", event => {
      if (!zone.contains(event.relatedTarget)) zone.classList.remove("is-over");
    });
    zone.addEventListener("drop", event => {
      event.preventDefault();
      zone.classList.remove("is-over");
      const id = event.dataTransfer.getData("text/plain");
      const card = document.getElementById(id);
      if (card && board.contains(card)) classify(card, category.key, items);
    });
    zones[category.key] = items;
  });
  const statementBank = el("div", "", knowledge);
  statementBank.className = "statement-bank";
  const facts = [
    { text: "الجزء أقل من الكل.", category: "analytical" },
    { text: "المثلث له ثلاثة أضلاع.", category: "analytical" },
    { text: "الحرارة تسبب غليان الماء عند توافر الظروف المناسبة.", category: "empirical" },
    { text: "يتمدد كثير من المعادن عند تسخينها.", category: "empirical" }
  ];
  const feedback = el("p", "صنّف العبارات الأربع لإكمال النشاط.", knowledge);
  feedback.className = "activity-note";
  feedback.setAttribute("aria-live", "polite");
  function recordTask() { updateLessonProgress(); }
  function classify(card, category, destination) {
    const message = card.querySelector(".statement-feedback");
    if (card.dataset.category !== category) {
      card.classList.add("is-wrong");
      message.textContent = "ليست هذه الفئة؛ فكّر هل يمكن التحقق منها بالتجربة؟";
      return;
    }
    card.classList.remove("is-wrong");
    card.classList.add("is-correct");
    card.draggable = false;
    card.querySelectorAll("button").forEach(choice => { choice.disabled = true; });
    message.textContent = "تصنيف صحيح ✓";
    destination.appendChild(card);
    if (statementBank.querySelectorAll(".statement-card:not(.is-correct)").length === 0) {
      feedback.textContent = "أحسنت! ميّزت بين الاستدلال المنطقي والدليل التجريبي.";
      feedback.className = "feedback-ok";
      recordTask("classification");
    }
  }
  facts.forEach((fact, index) => {
    const card = el("article", "", statementBank);
    card.className = "statement-card";
    card.id = `science-fact-${index + 1}`;
    card.draggable = true;
    card.dataset.category = fact.category;
    card.addEventListener("dragstart", event => {
      event.dataTransfer.setData("text/plain", card.id);
      event.dataTransfer.effectAllowed = "move";
    });
    el("p", fact.text, card);
    const actions = el("div", "", card);
    actions.className = "statement-actions";
    button("تحليلي", actions, () => classify(card, "analytical", zones.analytical));
    button("تجريبي", actions, () => classify(card, "empirical", zones.empirical));
    const statementFeedback = el("span", "", card);
    statementFeedback.className = "statement-feedback";
    statementFeedback.setAttribute("role", "status");
    statementFeedback.setAttribute("aria-live", "polite");
  });

  const physics = section("2. طبيعة علم الفيزياء");
  physics.innerHTML += '<blockquote class="physics-definition">الفيزياء هو العلم الذي يدرس المادة والمجالات المؤثرة عليها (كالجاذبية) واستغلال الطاقات المرتبطة بالمادة وحركتها.</blockquote><p>تساعدنا القوانين الفيزيائية على وصف العلاقات بين الكميات والتنبؤ بنتائجها.</p><div class="equation-grid"><article class="equation-card" tabindex="0" aria-label="قانون أوم: شدة التيار تساوي فرق الجهد مقسوماً على المقاومة"><span class="equation-formula" dir="ltr">I = V / R</span><p class="equation-hint">قانون أوم · شدة التيار = فرق الجهد ÷ المقاومة</p></article><article class="equation-card" tabindex="0" aria-label="تكافؤ الكتلة والطاقة، معادلة أينشتاين"><span class="equation-formula" dir="ltr">E = mc<sup>2</sup></span><p class="equation-hint">معادلة ألبرت أينشتاين · تكافؤ الكتلة والطاقة</p></article><article class="equation-card" tabindex="0" aria-label="قانون نيوتن الثاني: القوة تساوي الكتلة مضروبة في التسارع"><span class="equation-formula" dir="ltr">F = ma</span><p class="equation-hint">قانون نيوتن الثاني · القوة = الكتلة × التسارع</p></article></div>';
  addSymbolUnitTable(physics, "رموز ووحدات القوانين الفيزيائية", [
    { equation: "F = ma", symbol: "F", quantity: "القوة", unit: "N" },
    { equation: "F = ma", symbol: "m", quantity: "الكتلة", unit: "kg" },
    { equation: "F = ma", symbol: "a", quantity: "التسارع", unit: "m/s²" },
    { equation: "E = mc²", symbol: "E", quantity: "الطاقة", unit: "J" },
    { equation: "E = mc²", symbol: "m", quantity: "الكتلة", unit: "kg" },
    { equation: "E = mc²", symbol: "c", quantity: "سرعة الضوء", unit: "m/s" },
    { equation: "I = V / R", symbol: "I", quantity: "شدة التيار", unit: "A" },
    { equation: "I = V / R", symbol: "V", quantity: "فرق الجهد", unit: "V" },
    { equation: "I = V / R", symbol: "R", quantity: "المقاومة", unit: "Ω" }
  ]);

  const mathematics = section("3. الفيزياء والرياضيات");
  mathematics.innerHTML += '<p>نمثل القياسات بنقاط على الرسم البياني، ويساعدنا اتجاهها على اكتشاف العلاقة بين الكميات.</p><div class="lesson-chart-wrap"><svg id="fit-chart" class="lesson-chart" viewBox="0 0 640 400" role="img" aria-labelledby="fit-chart-title fit-chart-desc" dir="ltr"><title id="fit-chart-title">نقاط تبين علاقة خطية طردية</title><desc id="fit-chart-desc">كلما زاد فرق الجهد زادت شدة التيار. يظهر خط المواءمة عند الضغط على الزر.</desc><g aria-hidden="true"><line class="chart-grid" x1="75" y1="280" x2="580" y2="280"/><line class="chart-grid" x1="75" y1="220" x2="580" y2="220"/><line class="chart-grid" x1="75" y1="160" x2="580" y2="160"/><line class="chart-grid" x1="75" y1="100" x2="580" y2="100"/><line class="chart-grid" x1="175" y1="40" x2="175" y2="340"/><line class="chart-grid" x1="275" y1="40" x2="275" y2="340"/><line class="chart-grid" x1="375" y1="40" x2="375" y2="340"/><line class="chart-grid" x1="475" y1="40" x2="475" y2="340"/></g><line class="chart-axis" x1="75" y1="340" x2="590" y2="340"/><line class="chart-axis" x1="75" y1="340" x2="75" y2="35"/><path class="chart-fit-line" d="M 90 325 L 560 67"/><g aria-hidden="true"><circle class="chart-dot" cx="105" cy="315" r="8"/><circle class="chart-dot" cx="190" cy="272" r="8"/><circle class="chart-dot" cx="275" cy="228" r="8"/><circle class="chart-dot" cx="360" cy="183" r="8"/><circle class="chart-dot" cx="445" cy="137" r="8"/><circle class="chart-dot" cx="530" cy="93" r="8"/></g><text x="330" y="385" text-anchor="middle" font-size="18" font-family="Cairo,Tahoma,sans-serif" direction="rtl">فرق الجهد V</text><text x="24" y="185" text-anchor="middle" font-size="18" font-family="Cairo,Tahoma,sans-serif" direction="rtl" transform="rotate(-90 24 185)">شدة التيار I</text></svg></div><p class="chart-caption">تتجه النقاط صعوداً من اليسار إلى اليمين؛ أي إن العلاقة بين الكميتين طردية.</p>';
  const chart = mathematics.querySelector("#fit-chart");
  const chartAxisLabels = Array.from(chart.children).filter(child => child.tagName.toLowerCase() === "text");
  chartAxisLabels[0].textContent = "فرق الجهد V (V)";
  chartAxisLabels[1].textContent = "شدة التيار I (A)";
  const svgNamespace = "http://www.w3.org/2000/svg";
  [0, 2, 4, 6, 8, 10].forEach((value, index) => {
    const tick = document.createElementNS(svgNamespace, "text");
    tick.setAttribute("class", "chart-tick");
    tick.setAttribute("x", String(75 + index * 100));
    tick.setAttribute("y", "360");
    tick.setAttribute("text-anchor", "middle");
    tick.textContent = String(value);
    chart.appendChild(tick);
  });
  [0, 1, 2, 3, 4, 5].forEach((value, index) => {
    const tick = document.createElementNS(svgNamespace, "text");
    tick.setAttribute("class", "chart-tick");
    tick.setAttribute("x", "64");
    tick.setAttribute("y", String(345 - index * 60));
    tick.setAttribute("text-anchor", "end");
    tick.textContent = String(value);
    chart.appendChild(tick);
  });
  const fitButton = button("ارسم خط المواءمة الأفضل", mathematics, () => {
    const line = mathematics.querySelector(".chart-fit-line");
    const visible = line.classList.toggle("is-visible");
    fitButton.textContent = visible ? "إخفاء خط المواءمة الأفضل" : "ارسم خط المواءمة الأفضل";
    fitButton.setAttribute("aria-expanded", String(visible));
    if (visible) recordTask("graph");
  });
  mathematics.insertBefore(fitButton, mathematics.querySelector(".lesson-chart-wrap"));
  fitButton.setAttribute("aria-controls", "fit-chart");
  fitButton.setAttribute("aria-expanded", "false");
  const example = section("مثال 1: قانون أوم");
  el("p", "ما مقاومة مصباح كهربائي يمر فيه تيار مقداره 0.5 A عند توصيله بفرق جهد 60 V؟", example);
  addSymbolUnitTable(example, "الرموز والوحدات في المثال", [
    { equation: "R = V / I", symbol: "V", quantity: "فرق الجهد", unit: "V" },
    { equation: "R = V / I", symbol: "I", quantity: "شدة التيار", unit: "A" },
    { equation: "R = V / I", symbol: "R", quantity: "المقاومة المطلوبة", unit: "Ω" }
  ]);
  const solution = el("div", "", example);
  solution.className = "ohm-solution";
  solution.hidden = true;
  const working = el("ol", "", solution);
  [
    { label: "الخطوة 1: القانون", math: "R = V / I" },
    { label: "الخطوة 2: التعويض", math: "R = 60 V / 0.5 A" },
    { label: "الخطوة 3: الإجابة النهائية", math: "R = 120 Ω" }
  ].forEach(step => {
    const item = el("li", "", working);
    item.hidden = true;
    el("span", `${step.label}: `, item);
    const formula = el("bdi", step.math, item);
    formula.className = "ltr-math";
    formula.dir = "ltr";
  });
  const solutionSteps = Array.from(working.children);
  let revealedSteps = 0;
  const solutionButton = button("إظهار الحل", example, () => {
    if (solution.hidden) {
      solution.hidden = false;
      revealedSteps = 1;
      solutionSteps[0].hidden = false;
      solutionButton.textContent = "اعرض الخطوة التالية";
      solutionButton.setAttribute("aria-expanded", "true");
      recordTask("example");
      return;
    }
    if (revealedSteps < solutionSteps.length) {
      solutionSteps[revealedSteps].hidden = false;
      revealedSteps++;
      if (revealedSteps === solutionSteps.length) solutionButton.textContent = "إخفاء الحل";
      return;
    }
    solution.hidden = true;
    solutionSteps.forEach(step => { step.hidden = true; });
    revealedSteps = 0;
    solutionButton.textContent = "إظهار الحل";
    solutionButton.setAttribute("aria-expanded", "false");
  });
  solutionButton.className = "secondary-button";
  solutionButton.setAttribute("aria-expanded", "false");
  solutionButton.setAttribute("aria-controls", "ohm-solution");
  solution.id = "ohm-solution";

  const scientificMethod = section("4. الطريقة العلمية");
  el("p", "تساعدنا خطوات الطريقة العلمية على دراسة الظواهر بطريقة منظمة:", scientificMethod);
  const methodSteps = [
    { id: "question", text: "طرح الأسئلة" },
    { id: "hypothesis", text: "وضع الفرضيات" },
    { id: "experiment", text: "تصميم التجارب" },
    { id: "record", text: "تسجيل النتائج" },
    { id: "analysis", text: "تحليل النتائج" }
  ];
  const canonical = el("ol", "", scientificMethod);
  canonical.className = "method-steps";
  methodSteps.forEach(step => el("li", step.text, canonical));

  const game = el("div", "", scientificMethod);
  game.className = "order-game";
  el("h3", "تحدي الترتيب: رتّب خطوات الطريقة العلمية", game);
  el("p", "اسحب الخطوات، أو استخدم زري الأعلى والأسفل، ثم تحقق من ترتيبك.", game).className = "activity-note";
  const orderList = el("ol", "", game);
  orderList.className = "order-list";
  orderList.setAttribute("aria-label", "الخطوات التي يجب ترتيبها");
  const scrambled = methodSteps.slice();
  for (let n = scrambled.length - 1; n > 0; n--) {
    const swap = Math.floor(Math.random() * (n + 1));
    [scrambled[n], scrambled[swap]] = [scrambled[swap], scrambled[n]];
  }
  scrambled.forEach(step => {
    const item = el("li", "", orderList);
    item.className = "order-step";
    item.dataset.step = step.id;
    item.draggable = true;
    el("span", step.text, item);
    const controls = el("div", "", item);
    controls.className = "order-step-controls";
    const up = button("↑", controls, () => {
      if (item.previousElementSibling) orderList.insertBefore(item, item.previousElementSibling);
    });
    up.setAttribute("aria-label", `حرّك خطوة "${step.text}" إلى الأعلى`);
    const down = button("↓", controls, () => {
      if (item.nextElementSibling) orderList.insertBefore(item.nextElementSibling, item);
    });
    down.setAttribute("aria-label", `حرّك خطوة "${step.text}" إلى الأسفل`);
    item.addEventListener("dragstart", event => {
      event.dataTransfer.setData("text/plain", step.id);
      event.dataTransfer.effectAllowed = "move";
      item.setAttribute("aria-grabbed", "true");
    });
    item.addEventListener("dragend", () => item.removeAttribute("aria-grabbed"));
  });
  let draggedStep = null;
  orderList.addEventListener("dragstart", event => {
    draggedStep = event.target.closest(".order-step");
  });
  orderList.addEventListener("dragover", event => {
    event.preventDefault();
    const target = event.target.closest(".order-step");
    if (!draggedStep || !target || draggedStep === target) return;
    const bounds = target.getBoundingClientRect();
    const after = event.clientY > bounds.top + bounds.height / 2;
    orderList.insertBefore(draggedStep, after ? target.nextElementSibling : target);
  });
  orderList.addEventListener("drop", event => event.preventDefault());
  const orderFeedback = el("p", "", game);
  orderFeedback.className = "order-feedback";
  orderFeedback.setAttribute("role", "status");
  orderFeedback.setAttribute("aria-live", "polite");
  button("تحقق من الترتيب", game, () => {
    const isCorrect = Array.from(orderList.children).every((item, index) => item.dataset.step === methodSteps[index].id);
    orderFeedback.textContent = isCorrect
      ? "ممتاز! رتبت خطوات الطريقة العلمية ترتيباً صحيحاً."
      : "ليس الترتيب الصحيح بعد. راجع الخطوات وحاول مرة أخرى.";
    orderFeedback.className = isCorrect ? "order-feedback feedback-ok" : "order-feedback feedback-no";
    if (isCorrect) recordTask("method");
  });

  const scienceSections = [knowledge, physics, mathematics, scientificMethod];
  const reviewScienceStep = step => {
    const target = scienceSections[Math.max(0, Math.min(step, scienceSections.length - 1))];
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), reviewScienceStep);
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}
function renderMeasurementLesson(i, L) {
  const main = $("lesson");
  L = {
    ...L,
    objectives: [
      "أن يوضح معنى القياس والكمية الفيزيائية.",
      "أن يحدد الكمية وأداة القياس ووحدته من مثال قياس درجة حرارة مريض.",
      "أن يميز بين الكميات الأساسية والمشتقة وأنظمة وحداتها.",
      "أن يشتق وحدتي الحجم والسرعة من العلاقات الرياضية."
    ],
    summary: [
      "القياس مقارنة كمية مجهولة بكمية معيارية من النوع نفسه.",
      "يتكون القياس من كمية فيزيائية وأداة قياس ووحدة قياس.",
      "الطول والكتلة والزمن كميات أساسية، بينما المساحة والحجم والوزن والسرعة كميات مشتقة.",
      "تختلف وحدات الطول والكتلة بين أنظمة CGS وFPS وMKS، بينما وحدة الزمن هي الثانية.",
      "حجم متوازي المستطيلات = الطول × العرض × الارتفاع، والسرعة = المسافة ÷ الزمن."
    ],
    quiz: [
      {
        question: "ما المقصود بالقياس؟",
        options: [
          "مقارنة كمية مجهولة بوحدة من النوع نفسه",
          "مقارنة كميتين مختلفتين دون وحدة",
          "تحديد أداة القياس فقط"
        ],
        answer: 0,
        step: 0,
        why: "القياس مقارنة كمية مجهولة بكمية أخرى من نوعها تسمى وحدة القياس."
      },
      {
        question: "أي ترتيب يطابق مثال قياس درجة حرارة مريض؟",
        options: [
          "درجة الحرارة، مقياس الحرارة، الدرجة المئوية",
          "مقياس الحرارة، الدرجة المئوية، درجة الحرارة",
          "الدرجة المئوية، درجة الحرارة، مقياس الحرارة"
        ],
        answer: 0,
        step: 1,
        why: "الكمية هي درجة الحرارة، وأداتها مقياس الحرارة، ووحدتها الدرجة المئوية."
      },
      {
        question: "أي مما يأتي كمية أساسية؟",
        options: ["المساحة", "الكتلة", "الحجم"],
        answer: 1,
        step: 2,
        why: "الكتلة من الكميات الأساسية، أما المساحة والحجم فمن الكميات المشتقة."
      },
      {
        question: "ما وحدات الطول والكتلة والزمن في نظام MKS؟",
        options: ["m، kg، s", "cm، g، s", "ft، lb، s"],
        answer: 0,
        step: 3,
        why: "وحدات نظام MKS هي المتر للطول، والكيلوغرام للكتلة، والثانية للزمن."
      },
      {
        question: "ما وحدة السرعة عندما تقاس المسافة بالمتر والزمن بالثانية؟",
        options: ["m × m × m", "m/s", "kg × m"],
        answer: 1,
        step: 4,
        why: "السرعة تساوي المسافة مقسومة على الزمن، لذلك تكون وحدتها m/s."
      }
    ],
    vocabulary: [
      ...(L.vocabulary || []).filter(term => !["Unit", "Volume", "Speed"].includes(term.en)),
      { en: "Unit", ar: "وحدة", partOfSpeech: "اسم", definition: "مقدار معياري نقارن به كمية مجهولة." },
      { en: "Volume", ar: "الحجم", partOfSpeech: "اسم", definition: "كمية مشتقة تحسب بضرب الطول في العرض والارتفاع." },
      { en: "Speed", ar: "السرعة", partOfSpeech: "اسم", definition: "المسافة المقطوعة مقسومة على الزمن." }
    ]
  };
  LESSONS[i] = L;

  const objectives = el("section", "", main);
  objectives.className = "lesson-intro";
  el("h2", "أهداف الدرس", objectives);
  const objectiveDisclosure = el("details", "", objectives);
  objectiveDisclosure.className = "objective-theme";
  const objectiveSummary = el("summary", "أهداف التعلم", objectiveDisclosure);
  const objectiveList = el("ol", "", objectiveDisclosure);
  objectiveList.className = "objectives-list";
  objectiveList.id = "measurement-objectives";
  objectiveSummary.setAttribute("aria-controls", objectiveList.id);
  L.objectives.forEach(objective => el("li", objective, objectiveList));

  function recordTask() { updateLessonProgress(); }

  const definition = section("1. تعريف القياس");
  definition.id = "measurement-definition";
  const quote = el("blockquote", "القياس هو عملية مقارنة كمية مجهولة بكمية أخرى من نوعها (تسمى وحدة القياس) لمعرفة عدد مرات احتواء الأولى على الثانية.", definition);
  quote.className = "measurement-definition";
  const example = el("p", "", definition);
  example.className = "measurement-example";
  el("span", "💡", example).className = "measurement-example-icon";
  el("strong", "مثال من الحياة اليومية: ", example);
  el("span", "عند قياس درجة حرارة مريض، نقارن درجة حرارته بوحدة معيارية هي الدرجة المئوية باستخدام مقياس الحرارة.", example);

  const elements = section("2. عناصر القياس");
  elements.id = "measurement-elements";
  const elementGrid = el("div", "", elements);
  elementGrid.className = "measurement-elements";
  [
    { icon: "📦", title: "الكمية الفيزيائية", text: "خاصية يمكن قياسها والتعبير عنها بقيمة. مثال: درجة حرارة المريض." },
    { icon: "📏", title: "أداة القياس", text: "الأداة التي نستخدمها لتحديد مقدار الكمية. مثال: مقياس الحرارة." },
    { icon: "⚖️", title: "وحدة القياس", text: "مقدار معياري نقارن به الكمية المجهولة. مثال: الدرجة المئوية." }
  ].forEach(item => {
    const card = el("article", "", elementGrid);
    card.className = "measurement-element";
    el("span", item.icon, card).className = "measurement-element-icon";
    el("h3", item.title, card);
    el("p", item.text, card);
  });

  const sorting = section("3. الكميات الأساسية والمشتقة");
  sorting.id = "measurement-classification";
  el("p", "اختر «أساسية» أو «مشتقة» لكل كمية، ثم اضغط «تحقق» لمراجعة إجاباتك.", sorting);
  const game = el("div", "", sorting);
  game.className = "measurement-game";
  el("h3", "الكميات", game);
  const source = el("div", "", game);
  source.className = "measurement-sort-bank";
  const sortFeedback = el("p", "لم تُتحقق الإجابات بعد.", game);
  sortFeedback.className = "measurement-game-feedback";
  sortFeedback.setAttribute("aria-live", "polite");
  const quantities = [
    { name: "الطول", kind: "fundamental", reason: "كمية أساسية؛ لا تُشتق من كميات فيزيائية أخرى." },
    { name: "المساحة", kind: "derived", reason: "كمية مشتقة؛ تنتج من علاقة بين كميات أساسية." },
    { name: "الكتلة", kind: "fundamental", reason: "كمية أساسية؛ لا تُشتق من كميات فيزيائية أخرى." },
    { name: "الحجم", kind: "derived", reason: "كمية مشتقة؛ يحسب حجم متوازي المستطيلات بضرب أبعاده." },
    { name: "الزمن", kind: "fundamental", reason: "كمية أساسية؛ لا تُشتق من كميات فيزيائية أخرى." },
    { name: "الوزن", kind: "derived", reason: "كمية مشتقة؛ تنتج من علاقة بين كميات أساسية." },
    { name: "السرعة", kind: "derived", reason: "كمية مشتقة؛ تساوي المسافة مقسومة على الزمن." }
  ];
  function selectQuantity(item, kind) {
    item.dataset.placement = kind;
    item.classList.remove("is-correct", "is-wrong");
    item.querySelector(".measurement-sort-feedback").textContent = "";
    item.querySelector(".measurement-sort-reason").hidden = true;
    item.querySelectorAll(".measurement-sort-actions button").forEach(choice => {
      const selected = choice.dataset.kind === kind;
      choice.setAttribute("aria-pressed", String(selected));
      choice.classList.toggle("is-selected", selected);
    });
  }
  quantities.forEach((quantity, index) => {
    const item = el("article", "", source);
    item.className = "measurement-sort-item";
    item.id = `measurement-quantity-${index + 1}`;
    item.dataset.answer = quantity.kind;
    el("p", quantity.name, item);
    const actions = el("div", "", item);
    actions.className = "measurement-sort-actions";
    [
      { key: "fundamental", label: "أساسية" },
      { key: "derived", label: "مشتقة" }
    ].forEach(choice => {
      const choose = button(choice.label, actions, () => selectQuantity(item, choice.key));
      choose.dataset.kind = choice.key;
      choose.setAttribute("aria-pressed", "false");
    });
    el("span", "", item).className = "measurement-sort-feedback";
    const reason = el("p", quantity.reason, item);
    reason.className = "measurement-sort-reason";
    reason.hidden = true;
  });
  button("تحقق من الإجابات", game, () => {
    let correctCount = 0;
    game.querySelectorAll(".measurement-sort-item").forEach(item => {
      const correct = item.dataset.placement === item.dataset.answer;
      item.classList.toggle("is-correct", correct);
      item.classList.toggle("is-wrong", !correct);
      item.querySelector(".measurement-sort-feedback").textContent = correct ? "صحيح ✓" : "اختر الفئة المناسبة";
      item.querySelector(".measurement-sort-reason").hidden = false;
      if (correct) correctCount++;
    });
    if (correctCount === quantities.length) {
      sortFeedback.textContent = "أحسنت! صنّفت الكميات الأساسية والمشتقة تصنيفاً صحيحاً.";
      sortFeedback.className = "measurement-game-feedback feedback-ok";
      recordTask("sorting");
    } else {
      sortFeedback.textContent = `إجابات صحيحة: ${correctCount} من ${quantities.length}. راجع العناصر المميزة بالأحمر.`;
      sortFeedback.className = "measurement-game-feedback feedback-no";
    }
  });

  const systems = section("4. أنظمة الوحدات");
  systems.id = "measurement-systems";
  const unitSystems = [
    { key: "cgs", title: "النظام الفرنسي (CGS)", length: "سنتيمتر (cm)", mass: "غرام (g)", time: "ثانية (s)" },
    { key: "fps", title: "النظام البريطاني (FPS)", length: "قدم (ft)", mass: "رطل (lb)", time: "ثانية (s)" },
    { key: "si", title: "النظام الدولي (MKS/SI)", length: "متر (m)", mass: "كيلوغرام (kg)", time: "ثانية (s)", popular: true }
  ];
  const tabList = el("div", "", systems);
  tabList.className = "unit-tabs";
  tabList.setAttribute("role", "tablist");
  tabList.setAttribute("aria-label", "اختر نظام الوحدات");
  const panel = el("div", "", systems);
  panel.className = "unit-panel";
  panel.id = "unit-system-panel";
  panel.setAttribute("role", "tabpanel");
  let selectedSystem = "si";
  function activateSystem(system, focusTab) {
    selectedSystem = system.key;
    unitSystems.forEach(item => {
      const tab = tabList.querySelector(`#unit-tab-${item.key}`);
      const selected = item.key === selectedSystem;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panel.replaceChildren();
    panel.setAttribute("aria-labelledby", `unit-tab-${system.key}`);
    el("h3", system.title, panel);
    const values = el("div", "", panel);
    values.className = "unit-values";
    [
      { label: "الطول", value: system.length },
      { label: "الكتلة", value: system.mass },
      { label: "الزمن", value: system.time }
    ].forEach(entry => {
      const card = el("div", "", values);
      card.className = "unit-value";
      el("strong", entry.label, card);
      const value = el("bdi", entry.value, card);
      value.dir = "auto";
    });
    if (focusTab) tabList.querySelector(`#unit-tab-${system.key}`).focus();
    if (system.key !== "si") recordTask("units");
  }
  unitSystems.forEach(system => {
    const tab = button("", tabList, () => activateSystem(system, false));
    tab.id = `unit-tab-${system.key}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panel.id);
    tab.setAttribute("aria-selected", String(system.key === selectedSystem));
    tab.tabIndex = system.key === selectedSystem ? 0 : -1;
    el("span", system.title, tab);
    if (system.popular) el("span", "الأكثر استخداماً عالمياً", tab).className = "unit-tab-badge";
    tab.addEventListener("keydown", event => {
      const currentIndex = unitSystems.findIndex(item => item.key === selectedSystem);
      let nextIndex = currentIndex;
      if (event.key === "ArrowLeft") nextIndex = (currentIndex + 1) % unitSystems.length;
      else if (event.key === "ArrowRight") nextIndex = (currentIndex - 1 + unitSystems.length) % unitSystems.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = unitSystems.length - 1;
      else return;
      event.preventDefault();
      activateSystem(unitSystems[nextIndex], true);
    });
  });
  activateSystem(unitSystems.find(system => system.key === selectedSystem), false);

  el("h3", "مقارنة أنظمة الوحدات", systems);
  const comparisonRegion = el("div", "", systems);
  comparisonRegion.className = "unit-comparison-wrap";
  comparisonRegion.setAttribute("role", "region");
  comparisonRegion.setAttribute("aria-label", "مقارنة وحدات الطول والكتلة والزمن في أنظمة CGS وFPS وMKS");
  comparisonRegion.tabIndex = 0;
  const comparisonTable = el("table", "", comparisonRegion);
  comparisonTable.className = "unit-comparison-table";
  el("caption", "وحدات الكميات الأساسية في الأنظمة الثلاثة", comparisonTable);
  const comparisonHead = el("thead", "", comparisonTable);
  const headerRow = el("tr", "", comparisonHead);
  const quantityHeader = el("th", "الكمية", headerRow);
  quantityHeader.scope = "col";
  unitSystems.forEach(system => {
    const heading = el("th", system.title, headerRow);
    heading.scope = "col";
  });
  const comparisonBody = el("tbody", "", comparisonTable);
  [
    { label: "الطول", key: "length" },
    { label: "الكتلة", key: "mass" },
    { label: "الزمن", key: "time" }
  ].forEach(row => {
    const tableRow = el("tr", "", comparisonBody);
    const rowHeader = el("th", row.label, tableRow);
    rowHeader.scope = "row";
    unitSystems.forEach(system => {
      const cell = el("td", "", tableRow);
      const value = el("bdi", system[row.key], cell);
      value.dir = "auto";
    });
  });

  const derivation = section("5. كيف تُشتق الكميات؟");
  derivation.id = "measurement-derivation";
  const derivationLayout = el("div", "", derivation);
  derivationLayout.className = "box-derivation";
  const figure = el("figure", "", derivationLayout);
  figure.className = "box-derivation-figure";
  figure.innerHTML = '<svg viewBox="0 0 420 280" role="img" aria-labelledby="box-title box-desc" dir="ltr"><title id="box-title">متوازي مستطيلات</title><desc id="box-desc">رسم يوضح أبعاد متوازي المستطيلات: الطول والعرض والارتفاع.</desc><defs><marker id="box-arrow" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" fill="#0d9488"/></marker></defs><polygon points="95,75 260,75 320,115 155,115" fill="#dbeafe" stroke="#1e3a8a" stroke-width="3"/><polygon points="95,75 155,115 155,220 95,180" fill="#bfdbfe" stroke="#1e3a8a" stroke-width="3"/><polygon points="155,115 320,115 320,220 155,220" fill="#eff6ff" stroke="#1e3a8a" stroke-width="3"/><line x1="155" y1="242" x2="320" y2="242" stroke="#0d9488" stroke-width="2.5" marker-start="url(#box-arrow)" marker-end="url(#box-arrow)"/><text x="237" y="270" text-anchor="middle" font-size="17" font-family="Cairo,Tahoma,sans-serif" direction="rtl">الطول</text><line x1="75" y1="76" x2="75" y2="180" stroke="#0d9488" stroke-width="2.5" marker-start="url(#box-arrow)" marker-end="url(#box-arrow)"/><text x="47" y="132" text-anchor="middle" font-size="16" font-family="Cairo,Tahoma,sans-serif" direction="rtl">الارتفاع</text><line x1="165" y1="96" x2="315" y2="96" stroke="#475569" stroke-width="1.5" stroke-dasharray="5 5"/><text x="285" y="65" text-anchor="middle" font-size="16" font-family="Cairo,Tahoma,sans-serif" direction="rtl">العرض</text></svg><figcaption class="chart-caption">متوازي مستطيلات بأبعاد ثلاثة</figcaption>';
  const explanation = el("div", "", derivationLayout);
  explanation.className = "box-derivation-copy";
  el("p", "نحسب الحجم بضرب أبعاد متوازي المستطيلات الثلاثة في بعضها:", explanation);
  const formula = el("div", "", explanation);
  formula.className = "measurement-formula";
  const formulaText = el("bdo", "الحجم = الطول × العرض × الارتفاع", formula);
  formulaText.dir = "ltr";
  el("p", "إذا قيس كل بُعد بالمتر، فإن وحدة الحجم هي حاصل ضرب وحدات الطول ثلاث مرات:", explanation);
  const unitsFormula = el("div", "", explanation);
  unitsFormula.className = "measurement-formula";
  const units = el("bdi", "m × m × m = m³", unitsFormula);
  units.dir = "ltr";
  const conclusion = el("p", "إذن الحجم كمية مشتقة من الطول، ووحدته ", explanation);
  const derivedUnit = el("bdi", "m³ (متر مكعب)", conclusion);
  derivedUnit.className = "derived-unit";
  derivedUnit.dir = "auto";
  el("span", ".", conclusion);

  const speedCard = el("div", "", explanation);
  speedCard.className = "measurement-speed-card";
  el("h3", "السرعة كمية مشتقة", speedCard);
  el("p", "تُحسب السرعة بقسمة المسافة على الزمن:", speedCard);
  const speedFormula = el("div", "", speedCard);
  speedFormula.className = "measurement-formula";
  const speedMath = el("bdi", "v = d / t", speedFormula);
  speedMath.dir = "ltr";
  const speedUnitText = el("p", "إذا قيسَت المسافة بالمتر والزمن بالثانية، تكون وحدة السرعة ", speedCard);
  const speedUnit = el("bdi", "m/s", speedUnitText);
  speedUnit.dir = "ltr";
  el("span", ".", speedUnitText);

  const solvedExample = section("مثال محلول");
  solvedExample.classList.add("examples-card");
  el("h3", "تلميذة تقطع 5 أمتار في كل ثانية. احسب سرعتها.", solvedExample);
  const solution = el("ol", "", solvedExample);
  solution.hidden = true;
  solution.id = "measurement-speed-solution";
  [
    { label: "القانون: ", formula: "v = d / t" },
    { label: "التعويض: ", formula: "v = 5 m / 1 s" },
    { label: "النتيجة: ", formula: "v = 5 m/s" }
  ].forEach(step => {
    const item = el("li", "", solution);
    el("span", step.label, item);
    const formula = el("bdi", step.formula, item);
    formula.dir = "ltr";
  });
  const solutionButton = button("إظهار الحل", solvedExample, () => {
    solution.hidden = !solution.hidden;
    solutionButton.textContent = solution.hidden ? "إظهار الحل" : "إخفاء الحل";
    solutionButton.setAttribute("aria-expanded", String(!solution.hidden));
  });
  solutionButton.className = "secondary-button";
  solutionButton.setAttribute("aria-expanded", "false");
  solutionButton.setAttribute("aria-controls", solution.id);
  renderLessonSummary(L, main);
  buildQuiz(L, i, el("div", "", main), step => {
    const targets = [definition, elements, sorting, systems, derivation];
    (targets[step] || definition).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}
function renderMeasurementToolsLesson(i, L) {
  const main = $("lesson");
  L = {
    ...L,
    objectives: [
      "أن يربط أداة القياس بالكمية الفيزيائية المناسبة.",
      "أن يميز وحدات الطول والكتلة والزمن الأساسية.",
      "أن يحول بين وحدات الطول باستخدام السوابق المعيارية.",
      "أن يكتب العدد 5000 بالترميز العلمي ويميز بين الدقة والضبط."
    ],
    summary: [
      "تُستخدم أدوات مختلفة لقياس الطول والكتلة والزمن، ولكل كمية وحدة معيارية.",
      "وحدات الطول والكتلة والزمن في النظام الدولي هي المتر (m) والكيلوجرام (kg) والثانية (s).",
      "تعبر السوابق كيلو وسنتي وملي عن عوامل 10³ و10⁻² و10⁻³.",
      "يكتب العدد 5000 بالترميز العلمي هكذا: 5 × 10³.",
      "الدقة قرب القيمة الحقيقية، والضبط تقارب القياسات المتكررة من بعضها."
    ],
    quiz: [
      {
        question: "أي أداة يذكرها جدول أدوات قياس الطول؟",
        options: ["المسطرة المترية", "ميزان ذو الكفتين", "ساعة رقمية"],
        answer: 0,
        step: 1,
        why: "يذكر الكتاب المسطرة المترية ضمن أدوات قياس الطول."
      },
      {
        question: "ما وحدة قياس الكتلة الأساسية في النظام الدولي؟",
        options: ["المتر (m)", "الكيلوجرام (kg)", "الثانية (s)"],
        answer: 1,
        step: 1,
        why: "وحدة الكتلة في النظام الدولي هي الكيلوجرام (kg)."
      },
      {
        question: "ما عامل السابقة «كيلو»؟",
        options: ["10⁻²", "10³", "10⁻³"],
        answer: 1,
        step: 2,
        why: "السابقة كيلو تعني الضرب في 10³."
      },
      {
        question: "ما الترميز العلمي للعدد 5000؟",
        options: ["5 × 10³", "5 × 10⁻³", "500 × 10³"],
        answer: 0,
        step: 2,
        why: "نقل العلامة العشرية ثلاث خانات إلى اليسار، لذا 5000 = 5 × 10³."
      },
      {
        question: "ماذا يصف الضبط (Precision)؟",
        options: [
          "قرب القياس من القيمة الحقيقية",
          "تقارب القياسات المتكررة من بعضها",
          "اختيار وحدة قياس جديدة"
        ],
        answer: 1,
        step: 4,
        why: "الضبط يصف مدى تقارب القياسات المتكررة من بعضها."
      }
    ],
    vocabulary: [
      ...(L.vocabulary || []).filter(term => ![
        "Accuracy",
        "Precision",
        "Vernier Caliper",
        "Standard Meter",
        "Scientific Notation"
      ].includes(term.en)),
      { en: "Accuracy", ar: "الدقة", partOfSpeech: "اسم" },
      { en: "Precision", ar: "الضبط", partOfSpeech: "اسم" },
      { en: "Vernier Caliper", ar: "القدمة ذات الورنية", partOfSpeech: "اسم" },
      { en: "Standard Meter", ar: "المتر المعياري", partOfSpeech: "اسم" },
      { en: "Scientific Notation", ar: "الترميز العلمي", partOfSpeech: "اسم" }
    ]
  };
  LESSONS[i] = L;
  function recordTask() { updateLessonProgress(); }

  const objectives = el("section", "", main);
  objectives.className = "lesson-intro";
  el("h2", "أهداف الدرس", objectives);
  const objectiveDisclosure = el("details", "", objectives);
  objectiveDisclosure.className = "objective-theme";
  const objectiveSummary = el("summary", "أهداف التعلم", objectiveDisclosure);
  const objectiveList = el("ol", "", objectiveDisclosure);
  objectiveList.className = "objectives-list";
  objectiveList.id = "measurement-tools-objectives";
  objectiveSummary.setAttribute("aria-controls", objectiveList.id);
  L.objectives.forEach(objective => el("li", objective, objectiveList));

  const introduction = section("1. مقدمة");
  introduction.id = "measurement-tools-introduction";
  const introCard = el("div", "", introduction);
  introCard.className = "tools-intro-card";
  const introIcons = el("span", "", introCard);
  introIcons.className = "tools-intro-icons";
  introIcons.setAttribute("aria-hidden", "true");
  el("span", "📏", introIcons);
  el("span", "⚖️", introIcons);
  const introText = el("p", "لغة العلم تحتاج إلى دقة. لقد اتفق العلماء على النظام الدولي للوحدات (", introCard);
  const si = el("bdi", "SI", introText);
  si.dir = "ltr";
  el("span", ") ليكون مرجعاً ثابتاً للجميع.", introText);

  const toolsSection = section("2. أدوات القياس الرئيسية");
  toolsSection.id = "measurement-tools";
  const toolsGrid = el("div", "", toolsSection);
  toolsGrid.className = "tools-grid";
  [
    { key: "length", icon: "📏", title: "الشريط المتري", en: "Measuring Tape", quantity: "الطول", unit: "المتر (m)", detail: "من أدوات قياس الطول: المسطرة والشريط المتري والقدمة ذات الورنية." },
    { key: "mass", icon: "⚖️", title: "ميزان ذو الكفتين", en: "Balance", quantity: "الكتلة", unit: "الكيلوجرام (kg)", detail: "من أدوات قياس الكتلة: ميزان ذو الكفتين وميزان ذو الكفة الواحدة وميزان رقمي." },
    { key: "time", icon: "⏱️", title: "ساعة الإيقاف", en: "Stopwatch", quantity: "الزمن", unit: "الثانية (s)", detail: "من أدوات قياس الزمن: الساعة الرملية وساعة البندول والساعة الرقمية." },
    { key: "vernier", icon: "📐", title: "القدمة ذات الورنية", en: "Vernier Caliper", quantity: "الطول", unit: "المتر (m)", detail: "يذكرها الكتاب ضمن أدوات قياس الطول." },
    { key: "standard-meter", icon: "🔩", title: "المتر المعياري", en: "Standard Meter", quantity: "الطول", unit: "المتر (m)", detail: "المتر المعياري." }
  ].forEach(item => {
    const card = el("details", "", toolsGrid);
    card.className = "tool-card";
    const summary = el("summary", "", card);
    el("span", item.icon, summary).className = "tool-card-icon";
    const title = el("span", "", summary);
    title.className = "tool-card-title";
    el("span", item.title, title);
    const english = el("bdi", item.en, title);
    english.dir = "ltr";
    const meta = el("span", "", title);
    meta.className = "tool-card-meta";
    el("span", `الكمية: ${item.quantity}`, meta);
    const unitPreview = el("span", "", meta);
    el("span", "الوحدة: ", unitPreview);
    const unitPreviewText = el("bdi", item.unit, unitPreview);
    unitPreviewText.dir = "auto";
    const toggle = el("span", "", summary);
    toggle.className = "tool-card-toggle";
    el("span", "التفاصيل", toggle);
    el("span", "⌄", toggle).className = "tool-card-caret";
    const details = el("div", "", card);
    details.className = "tool-card-content";
    el("p", item.detail, details);
  });

  const prefixes = section("3. سوابق النظام الدولي");
  prefixes.id = "measurement-prefixes";
  el("p", "تساعد السوابق على التعبير عن مضاعفات المتر وأجزائه بسهولة.", prefixes);
  const tableWrap = el("div", "", prefixes);
  tableWrap.className = "prefix-table-wrap";
  const table = el("table", "", tableWrap);
  table.className = "prefix-table";
  table.dir = "rtl";
  const head = el("thead", "", table);
  const headerRow = el("tr", "", head);
  ["السابقة", "عامل التحويل", "مثال"].forEach(label => el("th", label, headerRow));
  const body = el("tbody", "", table);
  [
    { ar: "كيلو", en: "kilo", factor: "10³ = 1000", example: "1 km = 1000 m" },
    { ar: "سنتي", en: "centi", factor: "10⁻² = 0.01", example: "1 cm = 0.01 m" },
    { ar: "ملي", en: "milli", factor: "10⁻³ = 0.001", example: "1 mm = 0.001 m" }
  ].forEach(item => {
    const row = el("tr", "", body);
    const prefix = el("td", "", row);
    el("span", `${item.ar} `, prefix);
    const prefixEnglish = el("bdi", `(${item.en})`, prefix);
    prefixEnglish.dir = "ltr";
    [item.factor, item.example].forEach(value => {
      const cell = el("td", "", row);
      const math = el("bdi", value, cell);
      math.dir = "ltr";
    });
  });

  const notation = el("div", "", prefixes);
  notation.className = "scientific-notation";
  el("h3", "الترميز العلمي", notation);
  el("p", "لتمثيل 5000 بالترميز العلمي، ننقل العلامة العشرية ثلاث خانات إلى اليسار:", notation);
  const notationEquation = el("bdi", "5000 = 5 × 10³", notation);
  notationEquation.className = "scientific-notation-equation";
  notationEquation.dir = "ltr";
  const showSteps = button("إظهار خطوات التحويل", notation, () => {
    const visible = steps.hidden;
    steps.hidden = !visible;
    showSteps.textContent = visible ? "إخفاء خطوات التحويل" : "إظهار خطوات التحويل";
    showSteps.setAttribute("aria-expanded", String(visible));
  });
  showSteps.setAttribute("aria-expanded", "false");
  const steps = el("p", "", notation);
  steps.className = "scientific-notation-steps";
  steps.hidden = true;
  el("span", "نقلنا العلامة العشرية ثلاث خانات إلى اليسار: ", steps);
  const decimalSteps = el("bdi", "5000.0 → 5.0", steps);
  decimalSteps.dir = "ltr";
  el("span", "؛ لذلك نضرب الناتج في ", steps);
  const exponent = el("bdi", "10³", steps);
  exponent.dir = "ltr";
  el("span", " فنحصل على ", steps);
  const scientificResult = el("bdi", "5000 = 5 × 10³", steps);
  scientificResult.dir = "ltr";
  el("span", ".", steps);

  const practice = el("div", "", prefixes);
  practice.className = "prefix-practice";
  el("h3", "تدرب على التحويل", practice);
  const practiceGrid = el("div", "", practice);
  practiceGrid.className = "prefix-practice-grid";
  [
    { question: "5 km = ? m", answer: 5000, result: "5 km = 5000 m" },
    { question: "1 cm = ? m", answer: 0.01, result: "1 cm = 0.01 m" },
    { question: "1 mm = ? m", answer: 0.001, result: "1 mm = 0.001 m" }
  ].forEach((item, index) => {
    const card = el("div", "", practiceGrid);
    card.className = "prefix-practice-card";
    const questionLabel = el("label", "", card);
    questionLabel.htmlFor = `prefix-practice-answer-${index + 1}`;
    const conversion = el("bdi", item.question, questionLabel);
    conversion.dir = "ltr";
    const answerLabel = el("label", "الإجابة بالمتر", card);
    answerLabel.htmlFor = `prefix-practice-answer-${index + 1}`;
    const input = el("input", "", card);
    input.id = `prefix-practice-answer-${index + 1}`;
    input.type = "number";
    input.step = "any";
    input.inputMode = "decimal";
    input.dir = "ltr";
    input.setAttribute("aria-label", `الإجابة عن ${item.question}`);
    const feedback = el("p", "", card);
    feedback.className = "prefix-practice-feedback";
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    input.addEventListener("input", () => {
      if (input.value === "") {
        feedback.textContent = "";
        feedback.className = "prefix-practice-feedback";
        return;
      }
      const correct = Math.abs(Number(input.value) - item.answer) < 1e-12;
      feedback.textContent = correct ? `إجابة صحيحة: ${item.result}` : "غير صحيح بعد؛ راجع عامل التحويل.";
      feedback.className = `prefix-practice-feedback ${correct ? "feedback-ok" : "feedback-no"}`;
      if (correct) recordTask("conversion");
    });
  });

  const matching = section("4. لعبة التوصيل");
  matching.id = "measurement-matching";
  el("p", "اختر عنصراً من العمود الأول ثم اختر العنصر المطابق له من العمود الثاني.", matching);
  const game = el("div", "", matching);
  game.className = "matching-game";
  const matchingRounds = [
    {
      title: "الكميات ووحداتها",
      leftHeading: "الكمية",
      rightHeading: "الوحدة",
      rightOrder: ["mass", "time", "length"],
      pairs: [
        { key: "length", left: "الطول", right: "المتر" },
        { key: "mass", left: "الكتلة", right: "الكيلوجرام" },
        { key: "time", left: "الزمن", right: "الثانية" }
      ]
    },
    {
      title: "أدوات القياس والكميات",
      leftHeading: "الأداة",
      rightHeading: "الكمية",
      rightOrder: ["balance", "clock", "ruler"],
      pairs: [
        { key: "ruler", left: "المسطرة المترية", right: "الطول" },
        { key: "balance", left: "ميزان ذو الكفتين", right: "الكتلة" },
        { key: "clock", left: "ساعة رقمية", right: "الزمن" }
      ]
    },
    {
      title: "السوابق وقوى العدد 10",
      leftHeading: "السابقة",
      rightHeading: "القوة",
      rightDirection: "ltr",
      rightOrder: ["centi", "kilo", "milli"],
      pairs: [
        { key: "kilo", left: "كيلو", right: "10³" },
        { key: "centi", left: "سنتي", right: "10⁻²" },
        { key: "milli", left: "ملي", right: "10⁻³" }
      ]
    }
  ];
  function createMatchingRound(round) {
    const roundCard = el("div", "", game);
    roundCard.className = "matching-round";
    el("h3", round.title, roundCard);
    const columns = el("div", "", roundCard);
    columns.className = "matching-columns";
    const leftColumn = el("div", "", columns);
    leftColumn.className = "matching-column";
    el("h4", round.leftHeading, leftColumn);
    const leftOptions = el("div", "", leftColumn);
    leftOptions.className = "matching-options";
    const rightColumn = el("div", "", columns);
    rightColumn.className = "matching-column";
    el("h4", round.rightHeading, rightColumn);
    const rightOptions = el("div", "", rightColumn);
    rightOptions.className = "matching-options";
    const leftButtons = new Map();
    const matched = new Set();
    let selectedKey = null;
    const feedback = el("p", "اختر عنصراً من العمود الأول.", roundCard);
    feedback.className = "matching-feedback";
    feedback.setAttribute("role", "status");
    feedback.setAttribute("aria-live", "polite");
    const results = el("ul", "", roundCard);
    results.className = "matching-results";
    results.setAttribute("aria-label", "التوصيلات الصحيحة");

    function updateLeftSelection() {
      round.pairs.forEach(pair => {
        const option = leftButtons.get(pair.key);
        const selected = pair.key === selectedKey;
        option.classList.toggle("is-selected", selected);
        option.setAttribute("aria-pressed", String(selected));
      });
    }

    round.pairs.forEach(pair => {
      const option = button("", leftOptions, () => {
        if (matched.has(pair.key)) return;
        selectedKey = selectedKey === pair.key ? null : pair.key;
        updateLeftSelection();
        feedback.textContent = selectedKey
          ? `اختر ${round.rightHeading} المطابقة لـ ${pair.left}.`
          : "اختر عنصراً من العمود الأول.";
        feedback.className = "matching-feedback";
      });
      option.classList.add("matching-option");
      option.setAttribute("aria-pressed", "false");
      const label = el("bdi", pair.left, option);
      label.dir = round.leftDirection || "auto";
      leftButtons.set(pair.key, option);
    });

    const rightPairs = round.rightOrder.map(key => round.pairs.find(pair => pair.key === key));
    rightPairs.forEach(pair => {
      const option = button("", rightOptions, () => {
        if (!selectedKey) {
          feedback.textContent = "اختر عنصراً من العمود الأول أولاً.";
          feedback.className = "matching-feedback";
          return;
        }
        const selectedPair = round.pairs.find(item => item.key === selectedKey);
        if (selectedPair.right !== pair.right) {
          option.classList.add("is-incorrect");
          feedback.textContent = "هذا الاختيار غير مطابق؛ حاول مرة أخرى.";
          feedback.className = "matching-feedback feedback-no";
          window.setTimeout(() => option.classList.remove("is-incorrect"), 700);
          return;
        }

        matched.add(selectedPair.key);
        const leftOption = leftButtons.get(selectedPair.key);
        leftOption.classList.remove("is-selected");
        leftOption.classList.add("is-matched");
        leftOption.setAttribute("aria-pressed", "false");
        leftOption.disabled = true;
        option.classList.add("is-matched");
        option.disabled = true;
        el("li", `${selectedPair.left} ↔ ${selectedPair.right}`, results);
        selectedKey = null;
        updateLeftSelection();
        feedback.textContent = matched.size === round.pairs.length
          ? `أحسنت! أتممت ${matched.size} من ${round.pairs.length} توصيلات في هذه المجموعة.`
          : `توصيل صحيح: ${selectedPair.left} ↔ ${selectedPair.right}. أتممت ${matched.size} من ${round.pairs.length}.`;
        feedback.className = "matching-feedback feedback-ok";
        recordTask("matching");
        const nextPair = round.pairs.find(item => !matched.has(item.key));
        if (nextPair) leftButtons.get(nextPair.key).focus();
      });
      option.classList.add("matching-option");
      const label = el("bdi", pair.right, option);
      label.dir = round.rightDirection || "auto";
    });
  }
  matchingRounds.forEach(createMatchingRound);

  const accuracy = section("5. الدقة والضبط");
  accuracy.id = "measurement-accuracy";
  el("p", "تقارن الدقة القياس بالقيمة الحقيقية، بينما يصف الضبط مدى تقارب القياسات المتكررة من بعضها.", accuracy);
  const accuracyCards = el("div", "", accuracy);
  accuracyCards.className = "accuracy-cards";
  [
    {
      title: "الدقة",
      en: "Accuracy",
      description: "مدى قرب القياس من القيمة الحقيقية؛ الإصابات قريبة من مركز الهدف.",
      svg: '<svg class="accuracy-target" viewBox="0 0 120 120" role="img" aria-label="قياسات متجمعة قرب مركز الهدف"><circle cx="60" cy="60" r="54" fill="#dbeafe" stroke="#1e3a8a" stroke-width="2"/><circle cx="60" cy="60" r="40" fill="#fff" stroke="#1e3a8a" stroke-width="2"/><circle cx="60" cy="60" r="26" fill="#bfdbfe" stroke="#1e3a8a" stroke-width="2"/><circle cx="60" cy="60" r="12" fill="#0d9488"/><g fill="#dc2626"><circle cx="57" cy="57" r="4"/><circle cx="64" cy="58" r="4"/><circle cx="58" cy="65" r="4"/><circle cx="64" cy="64" r="4"/></g></svg>'
    },
    {
      title: "الضبط",
      en: "Precision",
      description: "مدى تقارب القياسات المتكررة من بعضها؛ الإصابات متجمعة في موضع واحد.",
      svg: '<svg class="accuracy-target" viewBox="0 0 120 120" role="img" aria-label="قياسات متجمعة في موضع واحد بعيد عن مركز الهدف"><circle cx="60" cy="60" r="54" fill="#dbeafe" stroke="#1e3a8a" stroke-width="2"/><circle cx="60" cy="60" r="40" fill="#fff" stroke="#1e3a8a" stroke-width="2"/><circle cx="60" cy="60" r="26" fill="#bfdbfe" stroke="#1e3a8a" stroke-width="2"/><circle cx="60" cy="60" r="12" fill="#0d9488"/><g fill="#dc2626"><circle cx="87" cy="31" r="4"/><circle cx="92" cy="33" r="4"/><circle cx="88" cy="37" r="4"/><circle cx="93" cy="38" r="4"/></g></svg>'
    }
  ].forEach(item => {
    const card = el("article", "", accuracyCards);
    card.className = "accuracy-card";
    card.insertAdjacentHTML("afterbegin", item.svg);
    const copy = el("div", "", card);
    copy.className = "accuracy-copy";
    const heading = el("h3", "", copy);
    el("span", `${item.title} `, heading);
    const english = el("bdi", `(${item.en})`, heading);
    english.dir = "ltr";
    el("p", item.description, copy);
  });

  renderLessonSummary(L, main);
  const reviewTargets = [introduction, toolsSection, prefixes, matching, accuracy];
  buildQuiz(L, i, el("div", "", main), step => {
    const target = reviewTargets[step] || introduction;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}
function renderEquationBuilderLesson(i, L) {
  const main = $("lesson");
  L = {
    ...L,
    objectives: [
      "أن يميز بين العلاقة الطردية والعلاقة العكسية بين الكميات.",
      "أن يستنتج قانون المسافة والزمن عند ثبات السرعة.",
      "أن يبني قانوناً من الكميات ورموزها.",
      "أن يوضح كيف تساعد الصيغة الرياضية على الدقة والتنبؤ."
    ],
    summary: [
      "تساعد الرموز الرياضية على التعبير الدقيق والمختصر عن العلاقات الفيزيائية.",
      "عند ثبات سرعة العداء، تتناسب المسافة طردياً مع الزمن.",
      "نسبة المسافة إلى الزمن ثابتة، وتمثل السرعة؛ ومن ذلك يُشتق قانون المسافة.",
      "عند ثبات المسافة، تزداد السرعة عندما يقل الزمن.",
      "تساعد الصيغ الرياضية على وصف العلاقات والتنبؤ بالنتائج."
    ],
    quiz: [
      {
        question: "عندما يجري العداء بسرعة ثابتة، ما العلاقة بين المسافة والزمن؟",
        options: ["علاقة طردية", "علاقة عكسية", "لا توجد علاقة"],
        answer: 0,
        step: 1,
        why: "عند ثبات السرعة، تزداد المسافة بزيادة الزمن."
      },
      {
        question: "ما ثابت التناسب بين المسافة والزمن عند ثبات السرعة؟",
        options: ["السرعة", "الزمن", "المسافة"],
        answer: 0,
        step: 2,
        why: "ثابت التناسب بين المسافة والزمن هو السرعة."
      },
      {
        question: "إذا ثبتت المسافة وزادت السرعة، فماذا يحدث للزمن؟",
        options: ["يقل", "يزيد", "يبقى ثابتاً"],
        answer: 0,
        step: 1,
        why: "عند ثبات المسافة، العلاقة بين السرعة والزمن عكسية."
      },
      {
        question: "أي قانون يعطي المسافة عند معرفة السرعة والزمن؟",
        options: ["d = vt", "t = dv", "v = dt"],
        answer: 0,
        step: 3,
        why: "نضرب السرعة في الزمن لنحصل على المسافة."
      },
      {
        question: "ما إحدى فوائد كتابة القانون بصيغة رياضية؟",
        options: ["التنبؤ بالنتائج", "تغيير الكميات المقاسة", "إلغاء وحدات القياس"],
        answer: 0,
        step: 4,
        why: "تتيح الصيغ الرياضية استخدام العلاقة لحساب نتائج متوقعة."
      }
    ],
    vocabulary: [
      ...(L.vocabulary || []).filter(term => !["Law", "Prediction", "Brevity"].includes(term.en)),
      { en: "Law", ar: "قانون", partOfSpeech: "اسم" },
      { en: "Prediction", ar: "التنبؤ", partOfSpeech: "اسم" },
      { en: "Brevity", ar: "الاختصار", partOfSpeech: "اسم" }
    ]
  };
  LESSONS[i] = L;
  function recordTask() { updateLessonProgress(); }

  const objectives = el("section", "", main);
  objectives.className = "lesson-intro";
  el("h2", "أهداف الدرس", objectives);
  const objectiveDisclosure = el("details", "", objectives);
  objectiveDisclosure.className = "objective-theme";
  const objectiveSummary = el("summary", "أهداف التعلم", objectiveDisclosure);
  const objectiveList = el("ol", "", objectiveDisclosure);
  objectiveList.className = "objectives-list";
  objectiveList.id = "equation-builder-objectives";
  objectiveSummary.setAttribute("aria-controls", objectiveList.id);
  L.objectives.forEach(objective => el("li", objective, objectiveList));

  const introduction = section("1. الرياضيات لغة الفيزياء");
  introduction.id = "equation-builder-introduction";
  const comparison = el("div", "", introduction);
  comparison.className = "formula-compare";
  const wordsCard = el("article", "", comparison);
  wordsCard.className = "formula-compare-card";
  el("h3", "الوصف بالكلمات · تقريبي", wordsCard);
  el("p", "عداء يجري بسرعة ثابتة؛ وتزداد المسافة التي يقطعها بزيادة الزمن.", wordsCard);
  const mathCard = el("article", "", comparison);
  mathCard.className = "formula-compare-card is-precise";
  el("h3", "الوصف بالرياضيات · دقيق", mathCard);
  const relation = el("bdi", "d ∝ t", mathCard);
  relation.className = "formula-compare-math";
  relation.dir = "ltr";
  el("p", "الرياضيات هي الأداة التي تمنح الفيزياء الدقة.", introduction).className = "formula-note";

  const proportions = section("2. العلاقات بين المتغيرات");
  proportions.id = "equation-builder-proportions";
  const proportionGrid = el("div", "", proportions);
  proportionGrid.className = "proportion-grid";
  [
    {
      type: "direct",
      icon: "↗️",
      title: "العلاقة الطردية",
      explanation: "عند ثبات السرعة، تزداد المسافة بزيادة الزمن.",
      trend: "t ↑ ، d ↑",
      formula: "d = vt",
      condition: "مثال توضيحي عند ثبات السرعة.",
      headers: [{ label: "الزمن", symbol: "t (s)" }, { label: "المسافة", symbol: "d (m)" }],
      rows: [["1", "2"], ["2", "4"], ["3", "6"]]
    },
    {
      type: "inverse",
      icon: "↕️",
      title: "العلاقة العكسية",
      explanation: "عند ثبات المسافة، يقل الزمن بزيادة السرعة.",
      trend: "v ↑ ، t ↓",
      formula: "t = d / v",
      condition: "مثال توضيحي عند ثبات المسافة.",
      headers: [{ label: "السرعة", symbol: "v (m/s)" }, { label: "الزمن", symbol: "t (s)" }],
      rows: [["2", "6"], ["3", "4"], ["4", "3"]]
    }
  ].forEach(relation => {
    const card = el("article", "", proportionGrid);
    card.className = `proportion-card is-${relation.type}`;
    const arrow = el("span", relation.icon, card);
    arrow.className = "proportion-arrow";
    arrow.setAttribute("aria-hidden", "true");
    const copy = el("div", "", card);
    el("h3", relation.title, copy);
    el("p", relation.explanation, copy);
    const trend = el("p", "", copy);
    trend.className = "proportion-trend";
    el("span", "اتجاه التغير: ", trend);
    const trendValues = el("bdi", relation.trend, trend);
    trendValues.dir = "ltr";
    const formula = el("p", "", copy);
    formula.className = "proportion-formula";
    el("span", "القانون: ", formula);
    const formulaValue = el("bdi", relation.formula, formula);
    formulaValue.dir = "ltr";
    const condition = el("p", relation.condition, copy);
    condition.className = "proportion-condition";
    const tableWrap = el("div", "", copy);
    tableWrap.className = "proportion-table-wrap";
    const table = el("table", "", tableWrap);
    table.className = "proportion-table";
    const tableHead = el("thead", "", table);
    const headerRow = el("tr", "", tableHead);
    relation.headers.forEach(header => {
      const cell = el("th", "", headerRow);
      el("span", header.label, cell);
      const symbol = el("bdi", header.symbol, cell);
      symbol.dir = "ltr";
    });
    const tableBody = el("tbody", "", table);
    relation.rows.forEach(rowValues => {
      const row = el("tr", "", tableBody);
      rowValues.forEach(value => {
        const cell = el("td", "", row);
        const number = el("bdi", value, cell);
        number.dir = "ltr";
      });
    });
  });

  const derivationExample = section("3. مثال محلول: اشتقاق قانون من بيانات");
  derivationExample.id = "equation-derivation-example";
  el("p", "مثال الكتاب: عداء يجري بسرعة ثابتة. نستخدم جدولاً رمزياً للمسافة والزمن، من دون إضافة قيم عددية غير واردة في المثال.", derivationExample);
  const dataTableWrap = el("div", "", derivationExample);
  dataTableWrap.className = "derivation-table-wrap";
  const dataTable = el("table", "", dataTableWrap);
  dataTable.className = "derivation-data-table";
  const dataHead = el("thead", "", dataTable);
  const dataHeader = el("tr", "", dataHead);
  [
    { label: "الزمن", symbol: "t" },
    { label: "المسافة", symbol: "d" }
  ].forEach(header => {
    const cell = el("th", "", dataHeader);
    el("span", header.label, cell);
    const symbol = el("bdi", `(${header.symbol})`, cell);
    symbol.dir = "ltr";
  });
  const dataBody = el("tbody", "", dataTable);
  [
    ["t₁", "d₁"],
    ["t₂", "d₂"],
    ["t₃", "d₃"]
  ].forEach(values => {
    const row = el("tr", "", dataBody);
    values.forEach(value => {
      const cell = el("td", "", row);
      const symbol = el("bdi", value, cell);
      symbol.dir = "ltr";
    });
  });
  const ratioStep = el("div", "", derivationExample);
  ratioStep.className = "law-derivation-step";
  el("h3", "1. نبحث عن النسبة الثابتة", ratioStep);
  const ratio = el("bdi", "d₁ / t₁ = d₂ / t₂ = d₃ / t₃ = α", ratioStep);
  ratio.dir = "ltr";
  el("p", "بما أن العداء يتحرك بسرعة ثابتة، فإن نسبة المسافة إلى الزمن ثابتة.", ratioStep);
  const lawStep = el("div", "", derivationExample);
  lawStep.className = "law-derivation-step";
  el("h3", "2. نكتب القانون", lawStep);
  el("p", "نسمي ثابت التناسب السرعة، ثم نعيد ترتيب النسبة لنحصل على قانون المسافة.", lawStep);
  const law = el("bdi", "d / t = v  ⇒  d = vt", lawStep);
  law.className = "law-derivation-law";
  law.dir = "ltr";

  const builderSection = section("4. لعبة بناء القانون");
  builderSection.id = "equation-builder";
  el("p", "اختر بطاقة كمية، ثم اختر الخانة التي تريد وضعها فيها. كوّن قانون السرعة.", builderSection);
  const builder = el("div", "", builderSection);
  builder.className = "equation-builder";
  const variables = [
    { key: "distance", name: "المسافة", symbol: "d" },
    { key: "time", name: "الزمن", symbol: "t" },
    { key: "speed", name: "السرعة", symbol: "v" }
  ];
  const slotData = [
    { key: "first", label: "الكمية 1" },
    { key: "second", label: "الكمية 2" },
    { key: "result", label: "النتيجة" }
  ];
  const slotValues = { first: null, second: null, result: null };
  const slotButtons = new Map();
  const chipButtons = new Map();
  let selectedChip = null;
  const slots = el("div", "", builder);
  slots.className = "equation-slots";
  slots.setAttribute("aria-label", "خانات العلاقة بين المسافة والزمن والسرعة، من اليسار إلى اليمين");
  function updateBuilder() {
    slotData.forEach(slotInfo => {
      const slot = slotButtons.get(slotInfo.key);
      const variable = variables.find(item => item.key === slotValues[slotInfo.key]);
      slot.replaceChildren();
      el("span", slotInfo.label, slot).className = "equation-slot-label";
      if (variable) {
        const value = el("span", "", slot);
        value.className = "equation-slot-value";
        el("span", variable.name, value);
        const symbol = el("bdi", `(${variable.symbol})`, value);
        symbol.dir = "ltr";
      } else {
        el("span", "اختر كمية", slot).className = "equation-slot-value";
      }
      slot.classList.toggle("is-filled", Boolean(variable));
      slot.classList.remove("is-correct");
      slot.setAttribute("aria-label", `${slotInfo.label}: ${variable ? `${variable.name} ${variable.symbol}` : "فارغة"}`);
    });
    variables.forEach(variable => {
      const chip = chipButtons.get(variable.key);
      chip.classList.toggle("is-selected", selectedChip === variable.key);
      chip.classList.toggle("is-placed", Object.values(slotValues).includes(variable.key));
      chip.setAttribute("aria-pressed", String(selectedChip === variable.key));
    });
  }
  slotData.forEach((slotInfo, index) => {
    const slot = button("", slots, () => {
      if (!selectedChip) {
        setBuilderFeedback("اختر بطاقة كمية أولاً.", "equation-builder-feedback feedback-no");
        return;
      }
      Object.keys(slotValues).forEach(key => {
        if (key !== slotInfo.key && slotValues[key] === selectedChip) slotValues[key] = null;
      });
      slotValues[slotInfo.key] = selectedChip;
      selectedChip = null;
      updateBuilder();
      setBuilderFeedback("تم وضع الكمية. أكمل الخانات ثم اضغط «تحقق».");
    });
    slot.className = "equation-slot";
    slot.dir = "rtl";
    slotButtons.set(slotInfo.key, slot);
    if (index < slotData.length - 1) {
      const operator = el("span", index === 0 ? "÷" : "=", slots);
      operator.className = "equation-operator";
      operator.setAttribute("aria-hidden", "true");
    }
  });
  const chips = el("div", "", builder);
  chips.className = "equation-chip-list";
  variables.forEach(variable => {
    const chip = button("", chips, () => {
      selectedChip = selectedChip === variable.key ? null : variable.key;
      updateBuilder();
      setBuilderFeedback(selectedChip ? `اخترت ${variable.name}. اضغط الخانة المناسبة.` : "اختر بطاقة كمية للبدء.");
    });
    chip.className = "equation-chip";
    chip.dir = "rtl";
    chip.setAttribute("aria-pressed", "false");
    el("span", variable.name, chip);
    const symbol = el("bdi", `(${variable.symbol})`, chip);
    symbol.dir = "ltr";
    chipButtons.set(variable.key, chip);
  });
  const feedback = el("p", "اختر بطاقة كمية للبدء.", builder);
  feedback.className = "equation-builder-feedback";
  feedback.setAttribute("role", "status");
  feedback.setAttribute("aria-live", "polite");
  feedback.setAttribute("aria-atomic", "true");
  function setBuilderFeedback(message, className) {
    feedback.replaceChildren();
    el("span", message, feedback);
    feedback.className = className || "equation-builder-feedback";
  }
  function showBuilderLaw(law) {
    feedback.replaceChildren();
    el("span", "إجابة صحيحة. اقرأ القانون من اليسار إلى اليمين: ", feedback);
    const formula = el("span", "", feedback);
    formula.className = "equation-builder-law";
    formula.dir = "ltr";
    formula.setAttribute("role", "img");
    formula.setAttribute("aria-label", `${law.result} equals ${law.numerator} divided by ${law.denominator}`);
    const result = el("bdi", `${law.result} =`, formula);
    result.dir = "ltr";
    const fraction = el("span", "", formula);
    fraction.className = "equation-fraction";
    fraction.setAttribute("aria-hidden", "true");
    el("span", law.numerator, fraction).className = "equation-fraction-numerator";
    el("span", law.denominator, fraction).className = "equation-fraction-denominator";
    feedback.className = "equation-builder-feedback feedback-ok";
  }
  const controls = el("div", "", builder);
  controls.className = "equation-builder-controls";
  button("تحقق", controls, () => {
    const combination = `${slotValues.first}|${slotValues.second}|${slotValues.result}`;
    const validLaws = {
      "distance|time|speed": { result: "v", numerator: "d", denominator: "t" },
      "distance|speed|time": { result: "t", numerator: "d", denominator: "v" }
    };
    const wrongHints = {
      "time|distance|speed": "رتّب القسمة بحيث تكون المسافة ÷ الزمن لإيجاد السرعة.",
      "time|speed|distance": "لإيجاد المسافة، اضرب السرعة في الزمن بدلاً من قسمة الزمن على السرعة.",
      "speed|distance|time": "لإيجاد الزمن، اقسم المسافة على السرعة؛ لا تقسم السرعة على المسافة.",
      "speed|time|distance": "لإيجاد المسافة، اضرب السرعة في الزمن بدلاً من قسمة السرعة على الزمن."
    };
    const law = validLaws[combination];
    slotData.forEach(slotInfo => slotButtons.get(slotInfo.key).classList.toggle("is-correct", Boolean(law)));
    if (law) {
      showBuilderLaw(law);
      recordTask("equation");
    } else if (Object.values(slotValues).some(value => !value)) {
      setBuilderFeedback("أكمل الخانات الثلاث قبل التحقق.", "equation-builder-feedback feedback-no");
    } else if (new Set(Object.values(slotValues)).size !== 3) {
      setBuilderFeedback("استخدم كل كمية مرة واحدة في القانون.", "equation-builder-feedback feedback-no");
    } else {
      setBuilderFeedback(wrongHints[combination] || "راجع ترتيب الكميات في القسمة، ثم حاول مرة أخرى.", "equation-builder-feedback feedback-no");
    }
  });
  const reset = button("إعادة الترتيب", controls, () => {
    Object.keys(slotValues).forEach(key => { slotValues[key] = null; });
    selectedChip = null;
    updateBuilder();
    setBuilderFeedback("اختر بطاقة كمية للبدء.");
  });
  reset.className = "secondary-button";
  updateBuilder();

  const importance = section("5. أهمية كتابة القوانين بصيغة رياضية");
  importance.id = "equation-importance";
  const benefits = el("div", "", importance);
  benefits.className = "law-benefits";
  [
    { icon: "✍️", title: "الاختصار", en: "Brevity", description: "تعبر المعادلة عن ظاهرة معقدة في رموز بسيطة." },
    { icon: "🎯", title: "الضبط", en: "Precision", description: "تمنع الأخطاء والغموض في الفهم." },
    { icon: "🔭", title: "التنبؤ", en: "Prediction", description: "تتيح حساب نتائج مستقبلية، مثل حساب مسار الصواريخ." }
  ].forEach(item => {
    const card = el("article", "", benefits);
    card.className = "law-benefit";
    el("span", item.icon, card).className = "law-benefit-icon";
    const heading = el("h3", "", card);
    el("span", `${item.title} `, heading);
    const english = el("bdi", `(${item.en})`, heading);
    english.dir = "ltr";
    el("p", item.description, card);
  });

  renderLessonSummary(L, main);
  const reviewTargets = [introduction, proportions, derivationExample, builderSection, importance];
  buildQuiz(L, i, el("div", "", main), step => {
    const target = reviewTargets[step] || introduction;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
}
function renderLessonHeader(index, lesson, parent, existingIntro) {
  const header = el("header", "", parent);
  header.className = "lesson-intro border-t-4 border-teal-600 mb-6";
  if (existingIntro) {
    while (existingIntro.firstChild) header.appendChild(existingIntro.firstChild);
  } else {
    const unitIndex = MENU_UNITS.findIndex(unit => unit.chapters.some(chapter => index >= chapter.start && index < chapter.end));
    const unit = MENU_UNITS[unitIndex] || MENU_UNITS[0];
    const chapter = unit.chapters.find(item => index >= item.start && index < item.end) || unit.chapters[0];
    const chapterLabel = chapter.title ? ` · ${chapter.title}` : "";
    el("p", `${unit.title}${chapterLabel} · الدرس ${index - chapter.start + 1}`, header).className = "mb-1 font-bold text-teal-700";
    el("h1", lesson.title, header).className = "mb-2 mt-0 text-2xl font-bold text-slate-800";
  }
  const heading = header.querySelector("h1");
  if (heading) {
    heading.id = `lesson-${index + 1}`;
    heading.tabIndex = -1;
  }
  return header;
}
function renderEmbeddedLesson(index, lesson, main) {
  const originalNodes = Array.from(main.childNodes);
  const oldBreadcrumb = main.querySelector(".lesson-breadcrumb");
  const oldIntro = main.querySelector(".lesson-intro");
  const oldNavigation = main.querySelector(".lesson-navigation");
  const oldVocabulary = Array.from(main.querySelectorAll("section")).find(section => {
    const heading = section.querySelector("h2");
    return heading && heading.textContent.trim() === "مفردات علمية جديدة";
  });
  main.replaceChildren();
  renderLessonBreadcrumb(index, lesson, main);
  renderLessonHeader(index, lesson, main, oldIntro);
  originalNodes.forEach(node => {
    if (node !== oldBreadcrumb && node !== oldIntro && node !== oldNavigation && node !== oldVocabulary) main.appendChild(node);
  });
  vocabularyPractice(lesson.vocabulary || [], main);
  renderLessonNavigation(index, main);
  math(main);
}
function renderLessonContent(i, L) {
  const main = $("lesson");
  updateLessonProgress();
  if (L.interactiveLesson === "science") {
    renderScienceLesson(i, L);
    return;
  }
  if (L.interactiveLesson === "measurements") {
    renderMeasurementLesson(i, L);
    return;
  }
  if (L.interactiveLesson === "measurementTools") {
    renderMeasurementToolsLesson(i, L);
    return;
  }
  if (L.interactiveLesson === "equationBuilder") {
    renderEquationBuilderLesson(i, L);
    return;
  }
  if (i === 8) {
    renderMathematicsLesson(i, L);
    return;
  }
  if (i === 9) {
    renderForceAndMotionLesson(i, L);
    return;
  }
  if (i === 10) {
    renderNewtonLawsLesson(i, L);
    return;
  }
  if (i === 11) {
    renderInteractionForcesLesson(i, L);
    return;
  }
  if (i === 12) {
    renderVectorsLesson(i, L);
    return;
  }
  if (i === 13) {
    renderFrictionLesson(i, L);
    return;
  }
  if (i === 14) {
    renderForceMotion2DLesson(i, L);
    return;
  }
  if (i === 15) {
    renderProjectileMotionLesson(i, L);
    return;
  }
  if (i === 16) {
    renderCircularMotionLesson(i, L);
    return;
  }
  if (i === 17) {
    renderRelativeVelocityLesson(i, L);
    return;
  }
  if (i === 18) {
    renderGravitationLesson(i, L);
    return;
  }
  if (!L.steps) {
    el("p", "هذا الدرس قيد الإعداد.", section("قريباً"));
    vocabularyPractice(L.vocabulary || [], main);
    renderLessonNavigation(i, main, false);
    return;
  }
  const pre = section("ماذا يجب أن تعرف قبل الدرس؟");
  L.prerequisites.forEach(p => prerequisite(p, pre));

  const goToStep = explanation(L.steps);
  if (L.examples) examples(L.examples);
  if (i === 6) positionTimeGraphActivity(main);
  if (L.simulation === "motion") {
    const simulatorIntro = section("ابدأ بالمحاكي المبسط");
    simulatorIntro.classList.add("simulator-intro");
    el("p", "شاهد حركة السيارة وقراءات المسافة والزمن، ثم جرّب الرسم البياني التفاعلي أدناه.", simulatorIntro);
    const simulatorLink = el("a", "افتح محاكي الحركة المبسط", simulatorIntro);
    simulatorLink.href = "simple-motion-simulator.html";
    simulatorLink.className = "simulator-intro-link";

    const graph = section("جرّب بنفسك");
    graph.classList.add("graph-card");
    const badge = el("span", "تفاعلي", graph);
    badge.className = "interactive-badge";
    graph.insertBefore(badge, graph.firstChild);
    motionSim(graph);
  }

  renderLessonSummary(L, main);
  if (L.quiz && L.quiz.length) buildQuiz(L, i, el("div", "", main), goToStep);

  vocabularyPractice(L.vocabulary || [], main);
  renderLessonNavigation(i, main);
  math(main);
}
function renderChapter1Assessment() {
  const main = $("lesson");
  main.replaceChildren();

  const breadcrumb = el("nav", "", main);
  breadcrumb.className = "lesson-breadcrumb";
  breadcrumb.setAttribute("aria-label", "مسار التنقل");
  const homeLink = el("a", "الرئيسية", breadcrumb);
  homeLink.href = "index.html";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const unitLink = el("a", "الوحدة الثالثة: القوة", breadcrumb);
  unitLink.href = "index.html#unit-three";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const currentPage = el("span", "تقويم الفصل الأول", breadcrumb);
  currentPage.setAttribute("aria-current", "page");

  const header = el("section", "", main);
  header.className = "assessment-header-card";
  el("span", "📝", header).className = "assessment-header-icon";
  const headerCopy = el("div", "", header);
  el("p", "تقويم الفصل الأول", headerCopy).className = "assessment-eyebrow";
  el("h1", "تقويم الفصل الأول: القوى في بعد واحد", headerCopy);
  el("p", "أجب عن الأسئلة الخمسة، ثم تحقق من إجاباتك وراجع التلميحات.", headerCopy);

  const questions = [
    {
      question: "ما هي وحدة قياس القوة؟",
      options: ["النيوتن", "الجول", "الكيلوجرام"],
      answer: 0,
      hint: "وحدة القوة في النظام الدولي هي النيوتن."
    },
    {
      question: "جسم تؤثر عليه قوة مقدارها \u206620 N\u2069 لليمين وقوة مقدارها \u20665 N\u2069 لليسار. ما القوة المحصلة؟",
      options: ["\u206625 N\u2069 لليمين", "\u206615 N\u2069 لليمين", "\u206615 N\u2069 لليسار"],
      answer: 1,
      hint: "اطرح القوة الأصغر من الأكبر؛ اتجاه المحصلة نحو القوة الأكبر: \u206620 N - 5 N = 15 N\u2069 لليمين."
    },
    {
      question: "ماذا يحدث لراكب في سيارة عند توقفها فجأة؟",
      options: [
        "يندفع إلى الأمام بسبب القصور الذاتي",
        "يندفع إلى الخلف بسبب القصور الذاتي",
        "يتوقف جسمه في اللحظة نفسها"
      ],
      answer: 0,
      hint: "يميل جسم الراكب إلى الاستمرار في الحركة إلى الأمام."
    },
    {
      question: "جسم كتلته \u20665 kg\u2069 يتحرك بتسارع \u20664 m/s²\u2069. احسب القوة المحصلة.",
      options: ["\u20669 N\u2069", "\u206620 N\u2069", "\u20661.25 N\u2069"],
      answer: 1,
      hint: "استخدم القانون الثاني: \u2066F = m × a = 5 × 4 = 20 N\u2069."
    },
    {
      question: "عندما تسبح وتدفع الماء للخلف، ما قوة رد الفعل؟",
      options: [
        "الماء يدفعك إلى الأمام",
        "الماء يدفعك إلى الخلف",
        "لا توجد قوة رد فعل"
      ],
      answer: 0,
      hint: "يدفع الماء السباح إلى الأمام بقوة مساوية ومعاكسة."
    }
  ];

  const form = el("form", "", main);
  form.className = "assessment-form";
  form.noValidate = true;
  const cards = questions.map((question, index) => {
    const card = el("section", "", form);
    card.className = "q assessment-question";
    el("h3", `${index + 1}. ${question.question}`, card);
    const options = question.options.map((option, optionIndex) => {
      const choice = button(option, card);
      choice.className = "quiz-option-button";
      choice.onclick = () => {
        card.dataset.selected = String(optionIndex);
        card.querySelectorAll(".quiz-option-button").forEach((item, itemIndex) => {
          item.classList.toggle("selected", itemIndex === optionIndex);
        });
      };
      return choice;
    });
    const feedback = el("p", "", card);
    feedback.className = "question-feedback";
    feedback.setAttribute("role", "status");
    const hint = el("p", "", card);
    hint.className = "question-hint";
    hint.hidden = true;
    el("strong", "تلميح: ", hint);
    hint.appendChild(document.createTextNode(question.hint));
    return { card, options, feedback, hint, question };
  });

  const checkButton = button("تحقق من الإجابات", form);
  checkButton.type = "submit";
  checkButton.className = "assessment-submit";
  const result = el("section", "", main);
  result.className = "assessment-result";
  result.setAttribute("role", "status");
  result.tabIndex = -1;
  result.hidden = true;
  const resultHeading = el("h2", "نتيجتك: ", result);
  const resultScore = el("span", "0", resultHeading);
  resultHeading.appendChild(document.createTextNode(" من 5"));
  const resultMessage = el("p", "", result);
  const resultActions = el("div", "", result);
  resultActions.className = "assessment-result-actions";
  button("أعد الاختبار", resultActions, renderChapter1Assessment).className = "secondary-button";
  const backNavigation = el("nav", "", main);
  backNavigation.className = "assessment-result-actions";
  backNavigation.setAttribute("aria-label", "العودة إلى الوحدة الثالثة");
  const backLink = el("a", "العودة إلى الوحدة الثالثة", backNavigation);
  backLink.href = "index.html#unit-three";
  backLink.className = "lesson-nav-button lesson-nav-previous";

  form.addEventListener("submit", event => {
    event.preventDefault();
    let score = 0;
    cards.forEach(({ card, options, feedback, hint, question }) => {
      const selected = Number(card.dataset.selected);
      const isCorrect = selected === question.answer;
      if (isCorrect) score++;
      card.classList.toggle("is-correct", isCorrect);
      card.classList.toggle("is-wrong", !isCorrect);
      options.forEach((option, optionIndex) => {
        option.disabled = true;
        if (optionIndex === question.answer) option.classList.add("ok");
        else if (optionIndex === selected) option.classList.add("no");
        option.classList.remove("selected");
      });
      feedback.textContent = isCorrect
        ? "إجابة صحيحة."
        : selected >= 0 && selected < options.length
          ? `إجابة غير صحيحة. الإجابة الصحيحة: ${question.options[question.answer]}`
          : `لم تختر إجابة. الإجابة الصحيحة: ${question.options[question.answer]}`;
      feedback.className = isCorrect ? "question-feedback feedback-ok" : "question-feedback feedback-no";
      hint.hidden = isCorrect;
    });
    checkButton.disabled = true;
    resultScore.textContent = String(score);
    resultMessage.textContent = score === questions.length
      ? "أحسنت! أجبت عن جميع الأسئلة إجابة صحيحة."
      : "راجع التلميحات والإجابات الصحيحة، ثم أعد الاختبار.";
    result.hidden = false;
    result.focus();
  });
}
function renderChapter2Assessment() {
  const main = $("assessment-container");
  main.replaceChildren();

  const breadcrumb = el("nav", "", main);
  breadcrumb.className = "lesson-breadcrumb";
  breadcrumb.setAttribute("aria-label", "مسار التنقل");
  const homeLink = el("a", "الرئيسية", breadcrumb);
  homeLink.href = "index.html";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const unitLink = el("a", "الوحدة الثالثة: القوة", breadcrumb);
  unitLink.href = "index.html#unit-three";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const currentPage = el("span", "تقويم الفصل الثاني", breadcrumb);
  currentPage.setAttribute("aria-current", "page");

  const header = el("section", "", main);
  header.className = "assessment-header-card";
  el("span", "🧭", header).className = "assessment-header-icon";
  const headerCopy = el("div", "", header);
  el("p", "تقويم الفصل الثاني", headerCopy).className = "assessment-eyebrow";
  el("h1", "تقويم الفصل الثاني: القوى في بعدين", headerCopy);
  el("p", "أجب عن الأسئلة الخمسة، ثم تحقق من إجاباتك وراجع التلميحات.", headerCopy);

  const questions = [
    {
      question: "أي من الكميات التالية كمية متجهة؟",
      options: ["Mass", "Time", "Velocity"],
      answer: 2,
      hint: "للسرعة المتجهة مقدار واتجاه، أما الكتلة والزمن فلهما مقدار فقط."
    },
    {
      question: "يمشي شخص 10 m شرقاً، ثم 3 m غرباً. ما الإزاحة المحصلة؟",
      options: ["13 m شرقاً", "7 m شرقاً", "7 m غرباً"],
      answer: 1,
      hint: "الحركتان في اتجاهين متعاكسين، لذا نطرح 3 m من 10 m وتكون المحصلة نحو الشرق."
    },
    {
      question: "أي نوع من الاحتكاك يكون أكبر عادةً؟",
      options: ["الاحتكاك السكوني (Static friction)", "الاحتكاك الحركي (Kinetic friction)", "هما متساويان"],
      answer: 0,
      hint: "يكون الحد الأقصى للاحتكاك السكوني عادةً أكبر من الاحتكاك الحركي."
    },
    {
      question: "لماذا نستخدم الزيت في محركات السيارات؟",
      options: ["لزيادة الاحتكاك", "لتقليل الاحتكاك", "لزيادة الكتلة"],
      answer: 1,
      hint: "يعمل الزيت مادةً مزيتة تقلل الاحتكاك بين أجزاء المحرك المتحركة."
    },
    {
      question: "إذا كان الجسم في حالة اتزان في بعدين، فما القوة المحصلة المؤثرة عليه؟",
      options: ["\u2066Fₙₑₜ = m · a\u2069", "\u2066Fₙₑₜ > 0\u2069", "\u2066Fₙₑₜ = 0\u2069"],
      answer: 2,
      hint: "في الاتزان تكون محصلة القوى في الاتجاهين الأفقي والرأسي صفراً: \u2066Fₙₑₜ = 0\u2069."
    }
  ];

  const form = el("form", "", main);
  form.className = "assessment-form";
  form.noValidate = true;
  const cards = questions.map((question, index) => {
    const card = el("section", "", form);
    card.className = "q assessment-question";
    el("h3", `${index + 1}. ${question.question}`, card);
    const options = question.options.map((option, optionIndex) => {
      const choice = button(option, card);
      choice.className = "quiz-option-button";
      choice.dir = "auto";
      choice.onclick = () => {
        card.dataset.selected = String(optionIndex);
        card.querySelectorAll(".quiz-option-button").forEach((item, itemIndex) => {
          item.classList.toggle("selected", itemIndex === optionIndex);
        });
      };
      return choice;
    });
    const feedback = el("p", "", card);
    feedback.className = "question-feedback";
    feedback.setAttribute("role", "status");
    const hint = el("p", "", card);
    hint.className = "question-hint";
    hint.hidden = true;
    el("strong", "تلميح: ", hint);
    hint.appendChild(document.createTextNode(question.hint));
    return { card, options, feedback, hint, question };
  });

  const checkButton = button("تحقق من الإجابات", form);
  checkButton.type = "submit";
  checkButton.className = "assessment-submit";
  const result = el("section", "", main);
  result.className = "assessment-result";
  result.setAttribute("role", "status");
  result.tabIndex = -1;
  result.hidden = true;
  const resultHeading = el("h2", "نتيجتك: ", result);
  const resultScore = el("span", "0", resultHeading);
  resultHeading.appendChild(document.createTextNode(" من 5"));
  const resultMessage = el("p", "", result);
  const resultActions = el("div", "", result);
  resultActions.className = "assessment-result-actions";
  button("أعد الاختبار", resultActions, renderChapter2Assessment).className = "secondary-button";
  const backNavigation = el("nav", "", main);
  backNavigation.className = "assessment-result-actions";
  backNavigation.setAttribute("aria-label", "العودة إلى الوحدة الثالثة");
  const backLink = el("a", "العودة إلى الوحدة الثالثة", backNavigation);
  backLink.href = "index.html#unit-three";
  backLink.className = "lesson-nav-button lesson-nav-previous";

  form.addEventListener("submit", event => {
    event.preventDefault();
    let score = 0;
    cards.forEach(({ card, options, feedback, hint, question }) => {
      const selected = Number(card.dataset.selected);
      const isCorrect = selected === question.answer;
      if (isCorrect) score++;
      card.classList.toggle("is-correct", isCorrect);
      card.classList.toggle("is-wrong", !isCorrect);
      options.forEach((option, optionIndex) => {
        option.disabled = true;
        if (optionIndex === question.answer) option.classList.add("ok");
        else if (optionIndex === selected) option.classList.add("no");
        option.classList.remove("selected");
      });
      feedback.textContent = isCorrect
        ? "إجابة صحيحة."
        : selected >= 0 && selected < options.length
          ? `إجابة غير صحيحة. الإجابة الصحيحة: ${question.options[question.answer]}`
          : `لم تختر إجابة. الإجابة الصحيحة: ${question.options[question.answer]}`;
      feedback.className = isCorrect ? "question-feedback feedback-ok" : "question-feedback feedback-no";
      hint.hidden = isCorrect;
    });
    checkButton.disabled = true;
    resultScore.textContent = String(score);
    resultMessage.textContent = score === questions.length
      ? "أحسنت! أجبت عن جميع الأسئلة إجابة صحيحة."
      : "راجع التلميحات والإجابات الصحيحة، ثم أعد الاختبار.";
    result.hidden = false;
    result.focus();
  });
}
function renderChapter3Assessment() {
  const main = $("assessment-container");
  main.replaceChildren();

  const breadcrumb = el("nav", "", main);
  breadcrumb.className = "lesson-breadcrumb";
  breadcrumb.setAttribute("aria-label", "مسار التنقل");
  const homeLink = el("a", "الرئيسية", breadcrumb);
  homeLink.href = "index.html";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const unitLink = el("a", "الوحدة الثالثة: القوة", breadcrumb);
  unitLink.href = "index.html#unit-three";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const currentPage = el("span", "تقويم الفصل الثالث", breadcrumb);
  currentPage.setAttribute("aria-current", "page");

  const header = el("section", "", main);
  header.className = "assessment-header-card";
  el("span", "🌌", header).className = "assessment-header-icon";
  const headerCopy = el("div", "", header);
  el("p", "تقويم الفصل الثالث", headerCopy).className = "assessment-eyebrow";
  el("h1", "تقويم الفصل الثالث: الحركة في بعدين", headerCopy);
  el("p", "أجب عن الأسئلة الخمسة، ثم تحقق من إجاباتك وراجع التلميحات.", headerCopy);

  const questions = [
    {
      question: "ما شكل مسار المقذوف عند إهمال مقاومة الهواء؟",
      options: ["خط مستقيم", "دائرة", "قطع مكافئ"],
      answer: 2,
      hint: "تتحد الحركة الأفقية المنتظمة مع الحركة الرأسية المتسارعة لتكوّنا مساراً منحنياً على شكل قطع مكافئ."
    },
    {
      question: "ماذا يحدث للسرعة الأفقية (\u2066vₓ\u2069) للمقذوف أثناء وجوده في الهواء؟",
      options: ["تزداد", "تتناقص", "تبقى ثابتة"],
      answer: 2,
      hint: "عند إهمال مقاومة الهواء لا توجد قوة أفقية محصلة، لذلك لا يوجد تسارع أفقي."
    },
    {
      question: "في الحركة الدائرية المنتظمة، ما اتجاه القوة الجاذبة المركزية؟",
      options: ["مماس للدائرة", "نحو مركز الدائرة", "بعيداً عن المركز"],
      answer: 1,
      hint: "تتجه القوة الجاذبة المركزية دائماً إلى داخل المسار، نحو مركز الدائرة."
    },
    {
      question: "تقترب سيارتان إحداهما من الأخرى؛ سرعة الأولى 60 كم/س والثانية 40 كم/س. ما سرعتهما النسبية؟",
      options: ["20 كم/س", "100 كم/س", "50 كم/س"],
      answer: 1,
      hint: "عند الحركة في اتجاهين متعاكسين نجمع السرعتين: 60 + 40 = 100 كم/س."
    },
    {
      question: "إذا نُصفت المسافة بين جسمين، فكيف تتغير قوة الجاذبية بينهما؟",
      options: ["تصبح نصف قيمتها", "تتضاعف", "تصبح أربعة أمثالها"],
      answer: 2,
      hint: "القوة تتناسب عكسياً مع مربع المسافة؛ لذا تقليل المسافة إلى النصف يزيد القوة أربعة أمثال."
    }
  ];

  const form = el("form", "", main);
  form.className = "assessment-form";
  form.noValidate = true;
  const cards = questions.map((question, index) => {
    const card = el("section", "", form);
    card.className = "q assessment-question";
    el("h3", `${index + 1}. ${question.question}`, card);
    const options = question.options.map((option, optionIndex) => {
      const choice = button(option, card);
      choice.className = "quiz-option-button";
      choice.dir = "auto";
      choice.onclick = () => {
        card.dataset.selected = String(optionIndex);
        card.querySelectorAll(".quiz-option-button").forEach((item, itemIndex) => {
          item.classList.toggle("selected", itemIndex === optionIndex);
        });
      };
      return choice;
    });
    const feedback = el("p", "", card);
    feedback.className = "question-feedback";
    feedback.setAttribute("role", "status");
    const hint = el("p", "", card);
    hint.className = "question-hint";
    hint.hidden = true;
    el("strong", "تلميح: ", hint);
    hint.appendChild(document.createTextNode(question.hint));
    return { card, options, feedback, hint, question };
  });

  const checkButton = button("تحقق من الإجابات", form);
  checkButton.type = "submit";
  checkButton.className = "assessment-submit";
  const result = el("section", "", main);
  result.className = "assessment-result";
  result.setAttribute("role", "status");
  result.tabIndex = -1;
  result.hidden = true;
  const resultHeading = el("h2", "نتيجتك: ", result);
  const resultScore = el("span", "0", resultHeading);
  resultHeading.appendChild(document.createTextNode(" من 5"));
  const resultMessage = el("p", "", result);
  const resultActions = el("div", "", result);
  resultActions.className = "assessment-result-actions";
  button("أعد الاختبار", resultActions, renderChapter3Assessment).className = "secondary-button";
  const backNavigation = el("nav", "", main);
  backNavigation.className = "assessment-result-actions";
  backNavigation.setAttribute("aria-label", "العودة إلى الوحدة الثالثة");
  const backLink = el("a", "العودة إلى الوحدة الثالثة", backNavigation);
  backLink.href = "index.html#unit-three";
  backLink.className = "lesson-nav-button lesson-nav-previous";

  form.addEventListener("submit", event => {
    event.preventDefault();
    let score = 0;
    cards.forEach(({ card, options, feedback, hint, question }) => {
      const selected = Number(card.dataset.selected);
      const isCorrect = selected === question.answer;
      if (isCorrect) score++;
      card.classList.toggle("is-correct", isCorrect);
      card.classList.toggle("is-wrong", !isCorrect);
      options.forEach((option, optionIndex) => {
        option.disabled = true;
        if (optionIndex === question.answer) option.classList.add("ok");
        else if (optionIndex === selected) option.classList.add("no");
        option.classList.remove("selected");
      });
      feedback.textContent = isCorrect
        ? "إجابة صحيحة."
        : selected >= 0 && selected < options.length
          ? `إجابة غير صحيحة. الإجابة الصحيحة: ${question.options[question.answer]}`
          : `لم تختر إجابة. الإجابة الصحيحة: ${question.options[question.answer]}`;
      feedback.className = isCorrect ? "question-feedback feedback-ok" : "question-feedback feedback-no";
      hint.hidden = isCorrect;
    });
    checkButton.disabled = true;
    resultScore.textContent = String(score);
    resultMessage.textContent = score === questions.length
      ? "أحسنت! أجبت عن جميع الأسئلة إجابة صحيحة."
      : "راجع التلميحات والإجابات الصحيحة، ثم أعد الاختبار.";
    result.hidden = false;
    result.focus();
  });
}
function renderGlossary() {
  const main = $("lesson");
  main.replaceChildren();

  const groups = MENU_UNITS.map(unit => ({ unit, terms: [] }));
  const seenWords = new Set();
  LESSONS.forEach((lesson, lessonIndex) => {
    const unitIndex = MENU_UNITS.findIndex(unit =>
      unit.chapters.some(chapter => lessonIndex >= chapter.start && lessonIndex < chapter.end)
    );
    if (unitIndex < 0 || !Array.isArray(lesson.vocabulary)) return;
    lesson.vocabulary.forEach(term => {
      const english = term.en.trim();
      const wordKey = english.toLocaleLowerCase();
      if (!english || seenWords.has(wordKey)) return;
      seenWords.add(wordKey);
      groups[unitIndex].terms.push({
        ...term,
        en: english,
        searchText: `${english} ${term.ar} ${term.partOfSpeech || "اسم"}`.toLocaleLowerCase()
      });
    });
  });
  groups.forEach(group => group.terms.sort((first, second) => first.en.localeCompare(second.en, "en")));

  const header = el("header", "", main);
  header.className = "glossary-header";
  el("h1", "مسرد المصطلحات الفيزيائية", header);
  el("p", "جميع المصطلحات العلمية الواردة في المنهج، مع النطق والمعنى.", header);

  const searchPanel = el("div", "", main);
  searchPanel.className = "glossary-search-panel";
  const searchLabel = el("label", "ابحث بالعربية أو الإنجليزية", searchPanel);
  searchLabel.htmlFor = "glossary-search";
  const search = el("input", "", searchPanel);
  search.id = "glossary-search";
  search.type = "search";
  search.className = "glossary-search";
  search.placeholder = "مثال: القوة أو Force";
  search.autocomplete = "off";
  search.setAttribute("aria-controls", "glossary-groups");
  const status = el("p", "", searchPanel);
  status.className = "glossary-search-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");

  const groupContainer = el("div", "", main);
  groupContainer.id = "glossary-groups";
  const searchableGroups = [];
  groups.forEach(group => {
    const section = el("section", "", groupContainer);
    section.className = "glossary-group";
    el("h2", group.unit.title, section);
    const list = el("div", "", section);
    list.className = "vocabulary-list";
    const rows = group.terms.map(term => {
      const row = el("article", "", list);
      row.className = "vocabulary-row glossary-term-row";
      row.dir = "rtl";
      el("strong", term.ar, row).className = "vocabulary-arabic";
      const english = el("bdi", term.en, row);
      english.className = "vocabulary-term";
      english.dir = "ltr";
      const partOfSpeech = term.partOfSpeech || "اسم";
      const badge = el("span", partOfSpeech, row);
      badge.className = `vocabulary-part${partOfSpeech.includes("صفة") ? " is-adjective" : ""}`;
      const audio = button("🔊", row, () => speakWord(term.en));
      audio.className = "vocabulary-audio";
      audio.setAttribute("aria-label", `استمع إلى نطق ${term.en}`);
      audio.title = `استمع إلى ${term.en}`;
      return { element: row, searchText: term.searchText };
    });
    searchableGroups.push({ section, rows });
  });

  const emptyMessage = el("p", "لا توجد مصطلحات تطابق بحثك.", main);
  emptyMessage.className = "glossary-empty";
  emptyMessage.hidden = true;
  const totalTerms = searchableGroups.reduce((total, group) => total + group.rows.length, 0);
  status.textContent = `عدد المصطلحات: ${totalTerms}`;

  search.addEventListener("input", () => {
    const query = search.value.trim().toLocaleLowerCase();
    let visibleTerms = 0;
    searchableGroups.forEach(group => {
      let groupVisible = 0;
      group.rows.forEach(row => {
        const matches = row.searchText.includes(query);
        row.element.hidden = !matches;
        if (matches) groupVisible++;
      });
      group.section.hidden = groupVisible === 0;
      visibleTerms += groupVisible;
    });
    status.textContent = `عدد المصطلحات المعروضة: ${visibleTerms}`;
    emptyMessage.hidden = visibleTerms > 0;
  });

  const backLink = el("a", "العودة إلى الرئيسية", main);
  backLink.href = "index.html";
  backLink.className = "lesson-nav-button lesson-nav-previous glossary-home-link";
}
function renderFinalExam() {
  const main = $("assessment-container");
  main.replaceChildren();

  const breadcrumb = el("nav", "", main);
  breadcrumb.className = "lesson-breadcrumb";
  breadcrumb.setAttribute("aria-label", "مسار التنقل");
  const homeLink = el("a", "الرئيسية", breadcrumb);
  homeLink.href = "index.html";
  el("span", "›", breadcrumb).setAttribute("aria-hidden", "true");
  const currentPage = el("span", "الامتحان النهائي", breadcrumb);
  currentPage.setAttribute("aria-current", "page");

  const header = el("section", "", main);
  header.className = "assessment-header-card final-exam-header";
  el("span", "🏆", header).className = "assessment-header-icon";
  const headerCopy = el("div", "", header);
  el("p", "تحدي الوحدات الثلاث", headerCopy).className = "assessment-eyebrow";
  el("h1", "الامتحان النهائي الشامل - الفيزياء", headerCopy);
  el("p", "15 سؤالاً لقياس فهمك للمفاهيم الأساسية في الوحدات الثلاث.", headerCopy);

  const units = [
    {
      title: "الوحدة الأولى: الفيزياء والمنهج العلمي",
      questions: [
        {
          question: "ما الخطوة المناسبة للبدء في دراسة ظاهرة علمية؟",
          options: ["طرح سؤال حول الظاهرة", "إعلان النتيجة قبل الملاحظة", "تجاهل البيانات"],
          answer: 0,
          hint: "تبدأ الدراسة العلمية بملاحظة الظاهرة وطرح سؤال يمكن اختباره."
        },
        {
          question: "ما وحدة قياس الطول الأساسية في النظام الدولي؟",
          options: ["الكيلوجرام", "المتر", "الثانية"],
          answer: 1,
          hint: "المتر هو وحدة الطول الأساسية في النظام الدولي."
        },
        {
          question: "أي أداة تناسب قياس كتلة جسم؟",
          options: ["ساعة إيقاف", "ميزان", "شريط قياس"],
          answer: 1,
          hint: "نستخدم الميزان لقياس الكتلة."
        },
        {
          question: "لماذا نستخدم وحدات قياس معيارية؟",
          options: ["لتسهيل مقارنة القياسات وتكرارها", "لجعل الكميات تتغير", "لإلغاء الحاجة إلى أدوات القياس"],
          answer: 0,
          hint: "تجعل الوحدات المعيارية النتائج مفهومة وقابلة للمقارنة والتكرار."
        },
        {
          question: "إذا كانت المسافة تتناسب طردياً مع الزمن، فأي تمثيل يناسب هذه العلاقة؟",
          options: ["خط مستقيم يمر بنقطة الأصل", "خط أفقي دائماً", "دائرة"],
          answer: 0,
          hint: "العلاقة الطردية بين كميتين تُمثل بخط مستقيم يمر بنقطة الأصل."
        }
      ]
    },
    {
      title: "الوحدة الثانية: الحركة",
      questions: [
        {
          question: "في مخطط حركة تظهر فيه نقاط الجسم عند فترات زمنية متساوية، ماذا تعني زيادة المسافة بين النقاط؟",
          options: ["أن الجسم يزداد سرعة", "أن الجسم ساكن", "أن الزمن يتناقص"],
          answer: 0,
          hint: "زيادة المسافات المقطوعة في فترات زمنية متساوية تدل على زيادة السرعة."
        },
        {
          question: "ماذا يمثل ميل منحنى الموقع-الزمن؟",
          options: ["الكتلة", "السرعة المتجهة", "القوة"],
          answer: 1,
          hint: "ميل منحنى الموقع-الزمن يساوي التغير في الموقع مقسوماً على التغير في الزمن."
        },
        {
          question: "كيف نحسب الإزاحة؟",
          options: ["الموقع الابتدائي − الموقع النهائي", "الموقع النهائي − الموقع الابتدائي", "المسافة × الزمن"],
          answer: 1,
          hint: "الإزاحة تساوي الموقع النهائي مطروحاً منه الموقع الابتدائي."
        },
        {
          question: "ما الذي يميز السرعة المتجهة عن السرعة القياسية؟",
          options: ["تتضمن السرعة المتجهة اتجاه الحركة", "تتضمن السرعة القياسية اتجاه الحركة", "لا ترتبط السرعة المتجهة بالزمن"],
          answer: 0,
          hint: "للسرعة المتجهة مقدار واتجاه، أما السرعة القياسية فلها مقدار فقط."
        },
        {
          question: "لماذا نحوّل الزمن إلى ثوانٍ عند حساب السرعة بوحدة m/s؟",
          options: ["لضمان توافق الوحدات مع وحدة السرعة", "لأن المتر يقاس بالدقائق", "لأن السرعة لا تعتمد على الزمن"],
          answer: 0,
          hint: "وحدة m/s تعني أمتاراً لكل ثانية، لذلك يجب التعبير عن الزمن بالثواني."
        }
      ]
    },
    {
      title: "الوحدة الثالثة: القوة",
      questions: [
        {
          question: "وفق قانون نيوتن الثالث، كيف تكون قوتا الفعل ورد الفعل؟",
          options: ["متساويتين مقداراً ومتعاكستين اتجاهاً وتؤثران في جسمين مختلفين", "متساويتين وفي الاتجاه نفسه وتؤثران في الجسم نفسه", "غير مرتبطتين"],
          answer: 0,
          hint: "لكل فعل رد فعل مساوٍ له في المقدار ومعاكس له في الاتجاه، ويؤثر في جسم آخر."
        },
        {
          question: "تؤثر قوتان في الاتجاه نفسه، مقداراهما 5 N و3 N. ما مقدار القوة المحصلة؟",
          options: ["2 N", "8 N", "15 N"],
          answer: 1,
          hint: "نجمع القوى التي تؤثر في الاتجاه نفسه: 5 + 3 = 8 N."
        },
        {
          question: "في أي اتجاه تؤثر قوة الاحتكاك عادةً؟",
          options: ["عكس الحركة أو اتجاه الانزلاق المحتمل", "في اتجاه الحركة دائماً", "إلى أعلى دائماً"],
          answer: 0,
          hint: "يقاوم الاحتكاك الحركة النسبية أو محاولة بدء الحركة بين السطحين."
        },
        {
          question: "عند إهمال مقاومة الهواء، ماذا يحدث للسرعة الأفقية للمقذوف؟",
          options: ["تبقى ثابتة", "تزداد باستمرار", "تتناقص إلى الصفر"],
          answer: 0,
          hint: "لا توجد قوة أفقية محصلة، لذا لا يوجد تسارع أفقي."
        },
        {
          question: "أي عبارة صحيحة عن الحركة الدائرية والجاذبية؟",
          options: [
            "القوة المركزية نحو مركز الدائرة، وتزداد قوة الجاذبية عند تقليل المسافة بين الجسمين",
            "القوة المركزية مماسية، وتقل الجاذبية عند تقليل المسافة",
            "القوة المركزية بعيداً عن المركز، ولا تتأثر الجاذبية بالمسافة"
          ],
          answer: 0,
          hint: "تتجه القوة المركزية نحو المركز، وتتبع الجاذبية قانون التناسب العكسي مع مربع المسافة."
        }
      ]
    }
  ];

  const form = el("form", "", main);
  form.className = "assessment-form final-exam-form";
  form.noValidate = true;
  const cards = [];
  let questionNumber = 0;
  units.forEach(unit => {
    const unitSection = el("section", "", form);
    unitSection.className = "final-exam-unit";
    el("h2", unit.title, unitSection);
    unit.questions.forEach(question => {
      questionNumber++;
      const card = el("article", "", unitSection);
      card.className = "assessment-question final-exam-question";
      el("h3", `${questionNumber}. ${question.question}`, card);
      const options = question.options.map((option, optionIndex) => {
        const choice = button(option, card);
        choice.className = "quiz-option-button";
        choice.dir = "auto";
        choice.onclick = () => {
          card.dataset.selected = String(optionIndex);
          card.querySelectorAll(".quiz-option-button").forEach((item, itemIndex) => {
            item.classList.toggle("selected", itemIndex === optionIndex);
          });
        };
        return choice;
      });
      const feedback = el("p", "", card);
      feedback.className = "question-feedback";
      feedback.setAttribute("role", "status");
      const hint = el("p", "", card);
      hint.className = "question-hint";
      hint.hidden = true;
      el("strong", "تلميح: ", hint);
      hint.appendChild(document.createTextNode(question.hint));
      cards.push({ card, options, feedback, hint, question });
    });
  });

  const checkButton = button("تحقق من الإجابات", form);
  checkButton.type = "submit";
  checkButton.className = "assessment-submit";
  const result = el("section", "", main);
  result.className = "assessment-result final-exam-result";
  result.setAttribute("role", "status");
  result.tabIndex = -1;
  result.hidden = true;
  const resultHeading = el("h2", "نتيجتك: ", result);
  const resultScore = el("span", "0", resultHeading);
  resultHeading.appendChild(document.createTextNode(" من 15"));
  const resultMessage = el("p", "", result);
  const resultActions = el("div", "", result);
  resultActions.className = "assessment-result-actions";
  button("أعد الامتحان", resultActions, renderFinalExam).className = "secondary-button";
  const backLink = el("a", "العودة إلى الرئيسية", main);
  backLink.href = "index.html";
  backLink.className = "lesson-nav-button lesson-nav-previous final-exam-home-link";

  form.addEventListener("submit", event => {
    event.preventDefault();
    let score = 0;
    cards.forEach(({ card, options, feedback, hint, question }) => {
      const selected = Number(card.dataset.selected);
      const isCorrect = selected === question.answer;
      if (isCorrect) score++;
      card.classList.toggle("is-correct", isCorrect);
      card.classList.toggle("is-wrong", !isCorrect);
      options.forEach((option, optionIndex) => {
        option.disabled = true;
        if (optionIndex === question.answer) option.classList.add("ok");
        else if (optionIndex === selected) option.classList.add("no");
        option.classList.remove("selected");
      });
      feedback.textContent = isCorrect
        ? "إجابة صحيحة."
        : selected >= 0 && selected < options.length
          ? `إجابة غير صحيحة. الإجابة الصحيحة: ${question.options[question.answer]}`
          : `لم تختر إجابة. الإجابة الصحيحة: ${question.options[question.answer]}`;
      feedback.className = isCorrect ? "question-feedback feedback-ok" : "question-feedback feedback-no";
      hint.hidden = isCorrect;
    });
    checkButton.disabled = true;
    resultScore.textContent = String(score);
    resultMessage.textContent = score >= 9
      ? "تهانينا! 🏆 اجتزت الامتحان النهائي بنجاح."
      : "واصل المحاولة! راجع الدروس ثم أعد الامتحان.";
    result.hidden = false;
    result.focus();
  });
}
function math(node) {
  if (window.renderMathInElement) renderMathInElement(node, {delimiters: [{left: "$", right: "$", display: false}]});
}
const menuMedia = matchMedia("(max-width:768px)");
let mobileMenuOpen = false, menuScrollY = 0;
function setMenuOpen(open, returnFocus) {
  if (!menuMedia.matches || mobileMenuOpen === open) return;
  mobileMenuOpen = open;
  const nav = $("menu"), backdrop = $("menu-backdrop");
  nav.classList.toggle("is-open", open);
  nav.inert = !open;
  nav.setAttribute("aria-hidden", String(!open));
  $("menu-open").setAttribute("aria-expanded", String(open));
  backdrop.hidden = !open;
  backdrop.classList.toggle("is-visible", open);
  if (open) {
    menuScrollY = window.scrollY;
    document.body.style.top = `-${menuScrollY}px`;
    document.body.classList.add("menu-open");
    $("menu-close").focus();
  } else {
    document.body.classList.remove("menu-open");
    document.body.style.top = "";
    window.scrollTo(0, menuScrollY);
    if (returnFocus !== false) $("menu-open").focus();
  }
}
function syncMenuMode() {
  const nav = $("menu"), backdrop = $("menu-backdrop");
  if (menuMedia.matches) {
    nav.inert = !mobileMenuOpen;
    nav.setAttribute("aria-hidden", String(!mobileMenuOpen));
    nav.classList.toggle("is-open", mobileMenuOpen);
    backdrop.hidden = !mobileMenuOpen;
    backdrop.classList.toggle("is-visible", mobileMenuOpen);
    $("menu-open").setAttribute("aria-expanded", String(mobileMenuOpen));
    return;
  }
  if (mobileMenuOpen) {
    mobileMenuOpen = false;
    document.body.classList.remove("menu-open");
    document.body.style.top = "";
    window.scrollTo(0, menuScrollY);
  }
  nav.classList.remove("is-open");
  nav.inert = false;
  nav.removeAttribute("aria-hidden");
  backdrop.hidden = true;
  backdrop.classList.remove("is-visible");
  $("menu-open").setAttribute("aria-expanded", "false");
}
function initApp() {
  buildMenu();
  syncMenuMode();
  $("menu-open").onclick = () => setMenuOpen(true);
  $("menu-close").onclick = () => setMenuOpen(false);
  $("menu-backdrop").onclick = () => setMenuOpen(false);
  $("clear-progress").onclick = clearProgress;
  document.addEventListener("keydown", event => {
    if (!mobileMenuOpen) return;
    if (event.key === "Escape") {
      setMenuOpen(false);
      return;
    }
    if (event.key === "Tab") {
      const focusable = Array.from($("menu").querySelectorAll("button:not(:disabled), a[href]"))
        .filter(item => !item.closest("[hidden]"));
      if (!focusable.length) return;
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !$("menu").contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !$("menu").contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  if (menuMedia.addEventListener) menuMedia.addEventListener("change", syncMenuMode);
  else menuMedia.addListener(syncMenuMode);

  if (document.body.dataset.page === "glossary") {
    Array.from(AVAILABLE_LESSONS).forEach(label);
    renderGlossary();
    return;
  }

  const assessmentPage = document.body.dataset.page;
  if (assessmentPage === "assessment3" || assessmentPage === "assessment4" || assessmentPage === "assessment5" || assessmentPage === "final_exam") {
    activeLesson = assessmentPage === "assessment3" ? 11 : assessmentPage === "assessment4" ? 14 : 18;
    Array.from(AVAILABLE_LESSONS).forEach(label);
    menuGroups.forEach((group, index) => {
      if (activeLesson >= group.start && activeLesson < group.end) setUnitExpanded(index, true);
    });
    if (menuButtons[activeLesson]) {
      menuButtons[activeLesson].classList.remove("active");
      menuButtons[activeLesson].removeAttribute("aria-current");
    }
    if (assessmentPage === "assessment3") renderChapter1Assessment();
    else if (assessmentPage === "assessment4") renderChapter2Assessment();
    else if (assessmentPage === "assessment5") renderChapter3Assessment();
    else renderFinalExam();
    updateLessonProgress();
    return;
  }

  const rawIndex = document.body.dataset.staticLessonIndex || document.body.dataset.lessonIndex;
  const lessonIndex = Number(rawIndex);
  if (!Number.isInteger(lessonIndex) || !AVAILABLE_LESSONS.has(lessonIndex)) {
    Array.from(AVAILABLE_LESSONS).forEach(label);
    return;
  }

  activeLesson = lessonIndex;
  Array.from(AVAILABLE_LESSONS).forEach(label);
  menuGroups.forEach((group, index) => {
    if (lessonIndex >= group.start && lessonIndex < group.end) setUnitExpanded(index, true);
  });

  const lesson = LESSONS[lessonIndex];
  const main = $("lesson");
  const hasEmbeddedLesson = [4, 5, 7, 8].includes(lessonIndex) &&
    main.querySelector(".lesson-breadcrumb") && main.querySelector(".lesson-intro");
  if (hasEmbeddedLesson) {
    renderEmbeddedLesson(lessonIndex, lesson, main);
  } else {
    main.replaceChildren();
    renderLessonBreadcrumb(lessonIndex, lesson, main);
    renderLessonHeader(lessonIndex, lesson, main);
    renderLessonContent(lessonIndex, lesson);
  }
  updateLessonProgress();
  label(lessonIndex);
}

document.addEventListener("DOMContentLoaded", initApp);