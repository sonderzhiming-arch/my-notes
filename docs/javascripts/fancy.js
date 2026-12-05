// 华彩层的动态部分：首页扉页的云雾与金粉、数字滚动、课程墨晕跟手、
// 全站阅读进度条、内容块滚动浮现。样式在 stylesheets/fancy.css
(function () {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("fx-js");

  /* ---------- 顶部阅读进度条（只建一次） ---------- */
  const bar = document.createElement("div");
  bar.className = "fx-progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  let ticking = false;
  const updateBar = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`;
    ticking = false;
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateBar);
      }
    },
    { passive: true }
  );
  window.addEventListener("resize", updateBar);

  /* ---------- 首页扉页 ---------- */
  function decorateHero(hero) {
    if (hero.querySelector(".fx-flecks")) return;

    const flecks = document.createElement("div");
    flecks.className = "fx-flecks";
    flecks.setAttribute("aria-hidden", "true");

    const mist = document.createElement("div");
    mist.className = "fx-mist";
    mist.setAttribute("aria-hidden", "true");
    mist.innerHTML = "<i></i><i></i><i></i>";

    hero.append(flecks, mist);

    if (!reduceMotion) startDust(hero);
    countUp(hero);
  }

  // 金粉：几十颗小光点慢慢往上飘，扉页不在视野里时暂停
  function startDust(hero) {
    const canvas = document.createElement("canvas");
    canvas.className = "fx-dust";
    canvas.setAttribute("aria-hidden", "true");
    hero.append(canvas);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let running = false;
    let raf = 0;
    const gold = () => getComputedStyle(hero).getPropertyValue("--fx-gold-soft").trim() || "#e6c27a";
    let color = gold();

    const resize = () => {
      w = hero.clientWidth;
      h = hero.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const count = Math.round(Math.min(46, Math.max(18, w / 22)));
    const motes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.6 + Math.random() * 1.8,
      vy: 0.08 + Math.random() * 0.22,
      sway: Math.random() * Math.PI * 2,
      tw: Math.random() * Math.PI * 2,
    }));

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = color;
      for (const m of motes) {
        m.y -= m.vy;
        m.sway += 0.01;
        m.tw += 0.03;
        if (m.y < -4) {
          m.y = h + 4;
          m.x = Math.random() * w;
        }
        const x = m.x + Math.sin(m.sway) * 6;
        ctx.globalAlpha = 0.25 + (Math.sin(m.tw) + 1) * 0.3;
        ctx.beginPath();
        ctx.arc(x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver((entries) => {
      const visible = entries[0].isIntersecting;
      if (visible && !running) {
        running = true;
        color = gold();
        raf = requestAnimationFrame(frame);
      } else if (!visible && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(hero);
    window.addEventListener("resize", resize);
    // 切换深浅色时换金粉颜色
    new MutationObserver(() => (color = gold())).observe(document.body, {
      attributes: true,
      attributeFilter: ["data-md-color-scheme"],
    });
  }

  // 统计数字从 0 滚到实际值
  function countUp(hero) {
    const nums = hero.querySelectorAll(".hero__stats b");
    nums.forEach((el, i) => {
      const target = parseInt(el.textContent, 10);
      if (!Number.isFinite(target) || reduceMotion) return;
      const duration = 1400 + i * 200;
      const start = performance.now() + 500 + i * 120;
      el.textContent = "0";
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        const eased = 1 - Math.pow(1 - t, 4);
        el.textContent = String(Math.round(target * eased));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  /* ---------- 首页课程：墨晕跟着鼠标 ---------- */
  function trackCourses() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll(".course-grid > ul > li").forEach((li) => {
      if (li.dataset.fxTrack) return;
      li.dataset.fxTrack = "1";
      li.addEventListener("pointermove", (e) => {
        const r = li.getBoundingClientRect();
        li.style.setProperty("--mx", `${e.clientX - r.left}px`);
        li.style.setProperty("--my", `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- 内容块滚动浮现 ----------
     只给小块内容做：长列表、长表格做浮现动画时浏览器要整块重新绘制，滚到那里会卡一下 */
  const revealSelector = [
    ".md-content .md-typeset > .admonition",
    ".md-content .md-typeset > details",
    ".md-content .md-typeset > .highlight",
    ".md-content .md-typeset > blockquote",
  ].join(",");
  const MAX_REVEAL_HEIGHT = 600;

  let revealIO = null;
  function reveal() {
    const items = document.querySelectorAll(revealSelector);
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("fx-in"));
      return;
    }
    if (!revealIO) {
      revealIO = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("fx-in");
              revealIO.unobserve(entry.target);
            }
          }
        },
        { rootMargin: "0px 0px -5% 0px", threshold: 0.05 }
      );
    }
    items.forEach((el) => {
      if (el.hasAttribute("data-fx-reveal")) return;
      if (el.offsetHeight > MAX_REVEAL_HEIGHT) {
        el.classList.add("fx-in");
        return;
      }
      // 首屏里已经看得见的不做动画，免得一打开页面就闪
      const top = el.getBoundingClientRect().top;
      if (top < window.innerHeight) {
        el.classList.add("fx-in");
        return;
      }
      el.setAttribute("data-fx-reveal", "");
      revealIO.observe(el);
    });
  }

  /* ---------- 每次打开页面都跑一遍 ---------- */
  const run = () => {
    const hero = document.querySelector(".md-typeset .hero");
    if (hero) decorateHero(hero);
    trackCourses();
    reveal();
    updateBar();
  };

  if (typeof document$ !== "undefined") {
    document$.subscribe(run);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
