// Fee drag: what a yearly fee on your balance costs you over the years,
// compared with a cheaper fee and with no fee at all.
// Runs entirely in the browser. Every input is kept in the page address so a
// link reproduces exactly what you see.
(function () {
  "use strict";

  var FIELDS = ["a", "m", "y", "r", "fa", "fb"];

  // Grow a balance month by month. Each month it earns its share of the yearly
  // return r, the fund takes its share of the yearly fee (so over a year it
  // takes fee of the balance), then the monthly addition goes in.
  // Rates are decimals. Returns one row per year.
  function simulate(start, monthly, years, r, fee) {
    var grow = Math.pow(1 + r, 1 / 12);
    var take = 1 - Math.pow(1 - fee, 1 / 12);
    var balance = start, paid = 0, putIn = start, rows = [];
    for (var y = 1; y <= years; y++) {
      for (var mo = 0; mo < 12; mo++) {
        balance *= grow;
        var f = balance * take;
        balance -= f;
        paid += f;
        balance += monthly;
        putIn += monthly;
      }
      rows.push({ year: y, balance: balance, paid: paid, putIn: putIn });
    }
    return rows;
  }

  function $(id) { return document.getElementById(id); }

  function num(x, digits) {
    return x.toLocaleString("en-US", { maximumFractionDigits: digits == null ? 0 : digits,
                                       minimumFractionDigits: digits == null ? 0 : digits });
  }

  function minus(s) { return s.charAt(0) === "-" ? "&minus;" + s.slice(1) : s; }

  function pct(x, digits) { return minus(num(x * 100, digits == null ? 1 : digits) + "%"); }

  // Fees are often tiny (0.03%), so show as many decimals as they need, up to 3.
  function feePct(x) {
    var s = (x * 100).toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
    if (s.indexOf(".") < 0 || s.split(".")[1].length < 2) s = (x * 100).toFixed(2);
    return s + "%";
  }

  function money(x) { return minus(num(x, 0)); }

  function read() {
    var v = {};
    FIELDS.forEach(function (k) { v[k] = parseFloat($(k).value); });
    return v;
  }

  // Check inputs; return a plain-English problem or "".
  function problem(v) {
    var names = { a: "starting amount", m: "amount added each month", y: "years",
                  r: "return before fees", fa: "fee A", fb: "fee B" };
    for (var i = 0; i < FIELDS.length; i++) {
      if (!isFinite(v[FIELDS[i]])) return "Fill in the " + names[FIELDS[i]] + ".";
    }
    if (v.a < 0 || v.m < 0) return "The starting amount and monthly addition can't be negative.";
    if (v.a === 0 && v.m === 0) return "Put in a starting amount, a monthly addition, or both.";
    if (v.y < 1 || v.y > 60 || Math.round(v.y) !== v.y) return "Years must be a whole number from 1 to 60.";
    if (v.r <= -100) return "The return must be above &minus;100%.";
    if (v.fa < 0 || v.fb < 0 || v.fa >= 100 || v.fb >= 100) return "Fees must be from 0% up to, but not including, 100%.";
    return "";
  }

  function render() {
    var v = read();
    var issue = problem(v);
    $("years").innerHTML = "";
    if (issue) {
      $("result").innerHTML = '<p class="warn">' + issue + "</p>";
      saveToAddress();
      return;
    }

    var r = v.r / 100, n = v.y;
    var A = simulate(v.a, v.m, n, r, v.fa / 100);
    var B = simulate(v.a, v.m, n, r, v.fb / 100);
    var Z = simulate(v.a, v.m, n, r, 0);
    var a = A[n - 1], b = B[n - 1], z = Z[n - 1];

    var html;
    if (v.fa === v.fb) {
      html = '<p class="answer">Both fees are ' + feePct(v.fa / 100) + ", so they end up the same: <b>" +
        money(a.balance) + "</b> after " + n + (n === 1 ? " year" : " years") + ".</p>";
    } else {
      var hi = v.fa > v.fb ? a : b, lo = v.fa > v.fb ? b : a;
      var hiFee = Math.max(v.fa, v.fb) / 100, loFee = Math.min(v.fa, v.fb) / 100;
      var gap = lo.balance - hi.balance;
      html = '<p class="answer">After ' + n + (n === 1 ? " year" : " years") + ", the " + feePct(hiFee) +
        " fee leaves you <b>" + money(gap) + "</b> less than the " + feePct(loFee) + " fee: " +
        money(hi.balance) + " instead of " + money(lo.balance) + ".</p>";
      if (lo.balance > 0) {
        html += "<p>That's " + pct(gap / lo.balance) + " of what you'd have";
        if (v.m > 0) {
          var yrs = num(gap / (v.m * 12), 1);
          html += ", or " + yrs + (yrs === "1.0" ? " year" : " years") + " of your monthly additions";
        }
        html += ".</p>";
      }
    }

    html += '<table class="facts compare"><thead><tr><th></th><th>Fee A, ' + feePct(v.fa / 100) +
      "</th><th>Fee B, " + feePct(v.fb / 100) + "</th><th>No fee</th></tr></thead><tbody>" +
      row("You put in", [a.putIn, b.putIn, z.putIn]) +
      row("You end with", [a.balance, b.balance, z.balance], true) +
      row("Fees taken", [a.paid, b.paid, 0]) +
      row("Growth those fees would have earned", [z.balance - a.balance - a.paid, z.balance - b.balance - b.paid, 0]) +
      row("Total cost of the fee", [z.balance - a.balance, z.balance - b.balance, 0], true) +
      "<tr><th>Share of the no-fee balance lost</th><td>" + share(a, z) + "</td><td>" + share(b, z) + "</td><td>0%</td></tr>" +
      "<tr><th>Your yearly return after the fee</th><td>" + pct(netReturn(r, v.fa / 100), 2) + "</td><td>" +
        pct(netReturn(r, v.fb / 100), 2) + "</td><td>" + pct(r, 2) + "</td></tr>" +
      "</tbody></table>";

    $("result").innerHTML = html;
    $("years").innerHTML = yearsTable(A, B, Z, n);
    saveToAddress();
  }

  function netReturn(r, fee) { return (1 + r) * (1 - fee) - 1; }

  function share(x, z) { return z.balance > 0 ? pct((z.balance - x.balance) / z.balance) : "n/a"; }

  function row(label, xs, bold) {
    var cells = xs.map(function (x) { return "<td>" + (bold ? "<b>" + money(x) + "</b>" : money(x)) + "</td>"; });
    return "<tr><th>" + label + "</th>" + cells.join("") + "</tr>";
  }

  // Every year for short spans; every 5 years (and the last) for long ones.
  function yearsTable(A, B, Z, n) {
    var step = n <= 15 ? 1 : 5, rows = "";
    for (var i = 0; i < n; i++) {
      var y = i + 1;
      if (y % step !== 0 && y !== n) continue;
      rows += "<tr><td>Year " + y + "</td><td>" + money(A[i].putIn) + "</td><td>" + money(A[i].balance) +
        "</td><td>" + money(B[i].balance) + "</td><td>" + money(Math.abs(B[i].balance - A[i].balance)) +
        '</td><td class="nofee">' + money(Z[i].balance) + "</td></tr>";
    }
    return '<table class="years"><thead><tr><th></th><th>Put in so far</th><th>Fee A</th><th>Fee B</th><th>Gap</th><th class="nofee">No fee</th></tr></thead><tbody>' +
      rows + "</tbody></table>";
  }

  function saveToAddress() {
    var q = new URLSearchParams();
    FIELDS.forEach(function (k) { if ($(k).value !== "") q.set(k, $(k).value); });
    history.replaceState(null, "", "?" + q.toString());
  }

  function loadFromAddress() {
    var q = new URLSearchParams(location.search);
    FIELDS.forEach(function (k) {
      var x = q.get(k);
      if (x !== null && x !== "" && isFinite(parseFloat(x))) $(k).value = x;
    });
  }

  $("share").addEventListener("click", function () {
    var done = function () {
      $("shared").textContent = "Copied.";
      setTimeout(function () { $("shared").textContent = ""; }, 2000);
    };
    if (navigator.clipboard) {
      navigator.clipboard.writeText(location.href).then(done, function () {
        $("shared").textContent = location.href;
      });
    } else {
      $("shared").textContent = location.href;
    }
  });

  $("inputs").addEventListener("input", render);
  $("inputs").addEventListener("submit", function (ev) { ev.preventDefault(); });
  loadFromAddress();
  render();

  // For tests.
  window.feeDrag = { simulate: simulate };
})();
