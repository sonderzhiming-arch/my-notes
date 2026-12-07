// 「书页」层：在正文标题上方加卷首小注（课程名 · 约几分钟读完 · 字数），
// 在文末加一枚「终」字小印。首页（有扉页的那页）不加。样式在 stylesheets/folio.css
(function () {
  function countText(article) {
    const copy = article.cloneNode(true);
    // 代码、公式和按钮文字不算字数
    copy.querySelectorAll("pre, code, .arithmatex, .headerlink, .md-clipboard, .folio-head").forEach((el) => el.remove());
    const text = copy.textContent || "";
    const cjk = (text.match(/[㐀-鿿]/g) || []).length;
    const words = (text.replace(/[㐀-鿿]/g, " ").match(/[A-Za-z][A-Za-z'-]*/g) || []).length;
    return { chars: cjk + words, minutes: Math.max(1, Math.round(cjk / 400 + words / 220)) };
  }

  function run() {
    const article = document.querySelector(".md-content__inner");
    if (!article || article.querySelector(".hero")) return;

    const h1 = article.querySelector("h1");
    if (h1 && !article.querySelector(".folio-head")) {
      const { chars, minutes } = countText(article);
      const tab = document.querySelector(".md-tabs__item--active .md-tabs__link");
      const head = document.createElement("div");
      head.className = "folio-head";

      const course = document.createElement("span");
      course.className = "folio-course";
      course.textContent = tab ? tab.textContent.trim() : "";
      const rule = document.createElement("span");
      rule.className = "folio-rule";
      rule.setAttribute("aria-hidden", "true");
      const meta = document.createElement("span");
      meta.className = "folio-meta";
      meta.textContent = `约 ${minutes} 分钟读完 · ${chars.toLocaleString("zh-CN")} 字`;

      if (course.textContent) head.append(course);
      head.append(rule, meta);
      h1.before(head);
    }

    if (!article.querySelector(".folio-end")) {
      const end = document.createElement("div");
      end.className = "folio-end";
      end.setAttribute("aria-hidden", "true");
      end.innerHTML = "<span>终</span>";
      article.append(end);
    }
  }

  if (typeof document$ !== "undefined") {
    document$.subscribe(run);
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
