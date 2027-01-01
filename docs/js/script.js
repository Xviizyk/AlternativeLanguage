// === 1. Consistent 16px 1.5-stroke Lucide line icons ===
const ICONS = {
  menu: '<line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  arrowLeft: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  arrowRight: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/>',
  cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  mark: '<path d="M7 4 3 20"/><path d="m14 4 4 16"/><path d="M5 14h11"/>'
};

function svgIcon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

// === 2. AL Syntax Highlighter (mirrors AlSyntax.alc + v2 stdlib) ===
const AL_KEYWORDS = new Set("Use,Embed,Class,Struct,Interface,Enum,Set,As,If,Else,While,For,In,Range,Return,Break,Continue,Try,Catch,Finally,Throw,Match,When,Default,By,Implements,Of,Public,Private,Protected,Static,Abstract,Override,Maybe,NotMaybe,Link,Lambda,Otherwise,IsA,And,Or,Not,Is,IsNot,To,Reference".split(","));
const AL_TYPES = new Set("Integer,Long,Float,Double,Boolean,String,List,Map,Func,Void,Error,Terminal,System,File,Directory,Path,Text,Math,MathI,MathL,MathF,MathD,Bits,Unsafe,Memory,Process,ProcessJob,PipeProcess,Assets,StringBuilder,Random,Vector2F,Vector2I,Vector3F,Vector3I,Vector4F,Vector4I,Vec2F,Vec3F,Vec4F,Mat4F,Float32Array,Int32Array,ByteArray,ByteBuffer,ByteData,StructArray,Utf8,Socket,TlsSocket,HttpClient,HttpServer,HttpRequest,HttpResponse,Json,DateTime,Regex,Thread,Mutex,CondVar,AtomicLong,WaitGroup,RwLock,Channel,Simd,Stack,Queue,PriorityQueue,HashSet,Pair,Algorithm,Assert,AlLang,AlFormat,AlSyntax".split(","));
const AL_CONSTS = new Set("True,False,Null,This,Base".split(","));

function escHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function highlightAL(code) {
  return code.split("\n").map(highlightALLine).join("\n");
}

function highlightALLine(line) {
  let out = "", i = 0, n = line.length, prevDot = false;
  while (i < n) {
    const ch = line[i];
    if (ch === " " || ch === "\t" || ch === "\r") {
      let s = i;
      while (i < n && (line[i] === " " || line[i] === "\t" || line[i] === "\r")) i++;
      out += line.slice(s, i);
      continue;
    }
    if (ch === "#") {
      let j = i + 1;
      while (j < n && line[j] !== "#") j++;
      if (j < n && line[j] === "#") j++;
      out += `<span class="tok-com">${escHtml(line.slice(i, j))}</span>`;
      i = j; prevDot = false;
      continue;
    }
    if (ch === '"') {
      let s = i;
      if (i + 2 < n && line[i+1] === '"' && line[i+2] === '"') {
        i += 3;
        while (i < n && !(line[i] === '"' && line[i+1] === '"' && line[i+2] === '"')) i++;
        if (i < n) i += 3;
      } else {
        i++;
        while (i < n && line[i] !== '"') {
          if (line[i] === "\\" && i + 1 < n) i += 2; else i++;
        }
        if (i < n) i++;
      }
      out += `<span class="tok-str">${escHtml(line.slice(s, i))}</span>`;
      prevDot = false;
      continue;
    }
    if (ch >= "0" && ch <= "9") {
      let s = i;
      if (ch === "0" && i + 1 < n && (line[i+1] === "x" || line[i+1] === "X" || line[i+1] === "b" || line[i+1] === "B")) {
        i += 2;
        while (i < n && /[0-9a-fA-FL]/.test(line[i])) i++;
      } else {
        while (i < n && /[0-9]/.test(line[i])) i++;
        if (i + 1 < n && line[i] === "." && /[0-9]/.test(line[i+1])) {
          i++;
          while (i < n && /[0-9]/.test(line[i])) i++;
        }
        if (i < n && (line[i] === "e" || line[i] === "E")) {
          let ep = i + 1;
          if (ep < n && (line[ep] === "+" || line[ep] === "-")) ep++;
          if (ep < n && /[0-9]/.test(line[ep])) {
            i = ep;
            while (i < n && /[0-9]/.test(line[i])) i++;
          }
        }
        if (i < n && (line[i] === "F" || line[i] === "D" || line[i] === "L")) i++;
      }
      out += `<span class="tok-num">${escHtml(line.slice(s, i))}</span>`;
      prevDot = false;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let s = i;
      while (i < n && /[A-Za-z0-9_]/.test(line[i])) i++;
      const w = line.slice(s, i);
      let k = i;
      while (k < n && (line[k] === " " || line[k] === "\t")) k++;
      let cls = "";
      if (!prevDot && AL_KEYWORDS.has(w)) cls = "tok-kw";
      else if (!prevDot && AL_CONSTS.has(w)) cls = "tok-const";
      else if (!prevDot && AL_TYPES.has(w)) cls = "tok-type";
      else if (k < n && line[k] === "(") cls = "tok-call";
      else if (ch >= "A" && ch <= "Z") cls = "tok-cls";
      out += cls ? `<span class="${cls}">${escHtml(w)}</span>` : escHtml(w);
      prevDot = false;
      continue;
    }
    out += `<span class="tok-op">${escHtml(ch)}</span>`;
    prevDot = (ch === ".");
    i++;
  }
  return out;
}

function highlightIR(code) {
  return code.split("\n").map(line => {
    const t = line.trim();
    if (t.startsWith("#") || t.startsWith(";")) return `<span class="tok-com">${escHtml(line)}</span>`;
    if (t.startsWith("fn ") || t.endsWith(":")) return `<span class="tok-cls">${escHtml(line)}</span>`;
    if (t.includes("FreeOwn") || t.includes("v2_dr_") || t.includes("Call dr_") || t.includes("v2_clo_dec") || t.includes("v2_box_dec") || t.includes("CallDtor")) {
      return `<span class="tok-str">${escHtml(line)}</span>`;
    }
    if (/(^|\s)(Call|CallVirt|CallInd|CallRt|Jmp|BrZero|BrNonZero|Ret|Throw|TryBegin|TryEnd|Catch)(\s|$)/.test(t)) {
      return `<span class="tok-type">${escHtml(line)}</span>`;
    }
    if (/(^|\s)(Const|ConstStr|ConstFloat|LoadLocal|StoreLocal|LoadField|StoreField|LoadGlobal|StoreGlobal|NewList|NewMap|NewObj|NewObjGc|Closure)(\s|$)/.test(t)) {
      return `<span class="tok-kw">${escHtml(line)}</span>`;
    }
    return escHtml(line);
  }).join("\n");
}

function codeBlock(code, lang = "al", title = "AL") {
  let body = escHtml(code.trim());
  if (lang === "al") body = highlightAL(code.trim());
  else if (lang === "ir") body = highlightIR(code.trim());
  const rawEnc = encodeURIComponent(code.trim()).replace(/'/g, "%27");
  return `<div class="code-block">
    <div class="code-header">
      <span>${escHtml(title)}</span>
      <button class="copy-btn" onclick="copyCode(this, '${rawEnc}')">${svgIcon('copy')}<span>Копировать</span></button>
    </div>
    <div class="code-inner"><pre><code>${body}</code></pre></div>
  </div>`;
}

// === 3. Pipeline Inspector Data (IR2 examples) ===
const PIPELINE_CASES = {
  hello: {
    file: "Hello.alc",
    target: "ELF x64 · ELF arm64 · PE+ x64 · Mach-O arm64",
    pane: "IR2 (фрагмент)",
    al: `Use Terminal

Class Hello {
	Main () {
		Set sum As Integer = 0
		For (i As Integer In Range(1, 11)) {
			sum += i
		}
		Terminal.OutLine(sum As String)
	}
}`,
    ir: `fn Hello.Hello_Main(This:Hello) -> Void
  entry:
    v0 = Const 0
    StoreLocal slot=1 v0
    v1 = Const 1
    v2 = Const 11
    StoreLocal slot=3 v1
    StoreLocal slot=4 v2
    Jmp fhead1
  fhead1:
    v3 = LoadLocal slot=3
    v4 = LoadLocal slot=4
    v5 = Lt v3, v4
    BrZero fend4 v5
    Jmp fbody2
  fbody2:
    StoreLocal slot=2 v3
    v6 = LoadLocal slot=1
    v7 = LoadLocal slot=2
    v8 = Add v6, v7
    StoreLocal slot=1 v8
    Jmp fstep3
  fend4:
    v11 = LoadLocal slot=1
    v12 = CallRt rt_str_from_i64 (v11) :String
    v13 = CallRt rt_out_line (v12) :Void
    v14 = Const 0
    Ret v14`
  },
  own: {
    file: "OwnDemo.alc",
    target: "--mem own · drop-функции и FreeOwn",
    pane: "IR2 (упрощённо)",
    al: `Use Terminal

Class OwnDemo {
	Borrow (xs As Link As List As Integer) {
		xs.Add(20)
	}
	Main () {
		Set a As List As Integer = [5]
		Borrow(a)
		Set b As List As Integer = a.Clone()
		Terminal.OutLine(b.Count() As String)
	}
}`,
    ir: `fn OwnDemo.OwnDemo_Main(This:OwnDemo) -> Void
  entry:
    v0 = Const 5
    v1 = NewList (v0) :List As Integer
    StoreLocal slot=1 v1
    v2 = LoadLocal slot=0
    v3 = LoadLocal slot=1
    v4 = CallVirt OwnDemo_Borrow (v2, v3) :Void
    v5 = LoadLocal slot=1
    v6 = Call v2_cl_0 (v5) :List As Integer
    StoreLocal slot=3 v6
    v7 = LoadLocal slot=3
    v8 = LoadField v7 :Integer
    v9 = CallRt rt_str_from_i64 (v8) :String
    v10 = CallRt rt_out_line (v9) :Void
    Call v2_dr_0 (v7)
    Call v2_dr_0 (v3)
    v11 = Const 0
    Ret v11`
  },
  opt: {
    file: "Demo.alc",
    target: "alc --ir2 Demo.alc · IrOpt2",
    pane: "IR2 после IrOpt2",
    al: `Class Demo {
	Calc (a As Integer, b As Integer) As Integer {
		Set k As Integer = 2 + 3 * 4
		Set dead As Integer = 999
		Set s1 As Integer = a + b
		Set s2 As Integer = a + b
		Return s1 + s2 + k
	}
}`,
    ir: `# folding: 2 + 3 * 4 -> Const 14 #
# DCE:     dead = 999 удалена      #
# CSE:     s2 переиспользует s1    #
fn Demo.Calc(a:Integer, b:Integer) -> Integer
  entry:
    v0 = LoadLocal slot=0
    v1 = LoadLocal slot=1
    v2 = Add v0, v1
    v3 = Add v2, v2
    v4 = Const 14
    v5 = Add v3, v4
    Ret v5`
  }
};

// === 4. Documentation Pages ===
const SECTIONS = [
  {
    group: "Введение",
    items: [
      { id: "overview", title: "Обзор языка AL" },
      { id: "quickstart", title: "Быстрый старт" },
      { id: "projects", title: "Проекты и пакеты" }
    ]
  },
  {
    group: "Основы языка",
    items: [
      { id: "syntax", title: "Синтаксис и типы" },
      { id: "control-flow", title: "Управление потоком и ошибки" },
      { id: "oop", title: "Классы, Struct и Enum" },
      { id: "generics-lambdas", title: "Дженерики, Lambda и Maybe" }
    ]
  },
  {
    group: "Память и система",
    items: [
      { id: "memory-modes", title: "Режимы памяти: gc, own, arena" },
      { id: "unsafe-simd", title: "Unsafe, Simd и буферы" }
    ]
  },
  {
    group: "Стандартная библиотека",
    items: [
      { id: "std-core", title: "Коллекции, текст, файлы, Math" },
      { id: "std-data", title: "JSON, Regex, DateTime и буферы" },
      { id: "std-concurrency", title: "Потоки, синхронизация и процессы" },
      { id: "std-network", title: "Сокеты, TLS и HTTP" }
    ]
  },
  {
    group: "Инструменты и компилятор",
    items: [
      { id: "cli-reference", title: "Справочник CLI (alc)" },
      { id: "testing-fmt", title: "Тест-раннер и форматтер" },
      { id: "lsp-tools", title: "LSP-сервер и внешние утилиты" },
      { id: "compiler-arch", title: "Архитектура компилятора v2" }
    ]
  }
];

const PAGES = {
  overview: {
    group: "Введение",
    title: "Язык программирования AL",
    lead: "AL компилируется напрямую в нативный машинный код без внешнего C-компилятора и линкера. Компилятор alc написан на самом AL, поддерживает 4 нативных таргета (linux-x64, linux-arm64, windows-x64, macos-arm64), три модели памяти, тест-раннер, форматтер, упаковщик библиотек ALL2 и встроенный LSP-сервер.",
    html: () => `
      <div class="hero-actions">
        <button class="btn-primary" onclick="navigate('quickstart')">Начать работу ${svgIcon('arrowRight')}</button>
        <button class="btn-secondary" onclick="navigate('cli-reference')">${svgIcon('terminal')} Справочник CLI</button>
      </div>

      <div class="pipeline-panel">
        <div class="pipeline-bar">
          <div class="pipeline-tabs" id="pipeTabs">
            <button class="pipe-btn active" onclick="switchPipeline('hello', this)">Hello.alc</button>
            <button class="pipe-btn" onclick="switchPipeline('own', this)">--mem own</button>
            <button class="pipe-btn" onclick="switchPipeline('opt', this)">--ir2 (IrOpt2)</button>
          </div>
          <div class="pipe-meta" id="pipeMeta"></div>
        </div>
        <div class="pipeline-split" id="pipeSplit"></div>
      </div>

      <h2 class="no-rule">Устройство языка и тулчейна</h2>
      <div class="index-grid">
        <div class="index-block">
          <h3>${svgIcon('layers')} Три модели памяти</h3>
          <p>Переключайте консервативный <code>gc</code>, borrow-checker <code>own</code> и слэб-арену <code>arena</code> флагом <code>--mem</code>.</p>
          <button class="index-link" onclick="navigate('memory-modes')">Модель памяти ${svgIcon('arrowRight')}</button>
        </div>
        <div class="index-block">
          <h3>${svgIcon('cpu')} Бэкенды v2</h3>
          <p>Регистровый IR2, линейный <code>IrRegAlloc</code> и прямая генерация ELF, PE+ (с PDB на x64) и Mach-O arm64 с подписью SHA-256.</p>
          <button class="index-link" onclick="navigate('compiler-arch')">Архитектура alc ${svgIcon('arrowRight')}</button>
        </div>
        <div class="index-block">
          <h3>${svgIcon('code')} Батарейки в комплекте</h3>
          <p>Коллекции, <code>Json</code>, <code>Regex</code> (PikeVM), <code>DateTime</code>, сокеты IPv4/IPv6, <code>TlsSocket</code>, <code>HttpClient/Server</code>, потоки и <code>Simd</code>.</p>
          <button class="index-link" onclick="navigate('std-data')">Стандартная библиотека ${svgIcon('arrowRight')}</button>
        </div>
        <div class="index-block">
          <h3>${svgIcon('terminal')} Инструменты разработки</h3>
          <p>Параллельный раннер <code>--test</code>, проверка stdlib <code>--check-std</code>, форматтер <code>--fmt</code> и встроенный <code>--lsp</code>.</p>
          <button class="index-link" onclick="navigate('testing-fmt')">Тесты и LSP ${svgIcon('arrowRight')}</button>
        </div>
      </div>

      <h2>Основные правила языка</h2>
      <ul>
        <li><strong>Один файл — один модуль:</strong> имя файла без расширения совпадает с именем объявленного <code class="inline">Class</code>, <code class="inline">Struct</code>, <code class="inline">Interface</code> или <code class="inline">Enum</code>.</li>
        <li><strong>Семантика значений по умолчанию:</strong> в <code class="inline">gc</code> и <code class="inline">arena</code> классы без <code class="inline">As Reference</code> и коллекции копируются при присваивании и передаче (для ссылки используйте <code class="inline">Link As T</code>). В <code class="inline">own</code> действует move-семантика.</li>
        <li><strong>Null-безопасность:</strong> возможный <code class="inline">Null</code> выражается типом <code class="inline">Maybe T</code> и проверяется статически до использования.</li>
        <li><strong>Самодостаточная сборка:</strong> модули <code class="inline">compiler/native</code> и <code class="inline">compiler/lib</code> встраиваются в бинарник компилятора как архив <code class="inline">ALL2</code>.</li>
      </ul>
    `
  },

  quickstart: {
    group: "Введение",
    title: "Быстрый старт",
    lead: "Создайте стартовый проект, проверьте типы и соберите нативный бинарник одной утилитой alc.",
    html: () => `
      <h2>Стартовый проект</h2>
      <p>Команда <code class="inline">--init</code> создаёт манифест <code class="inline">.alp</code> и файл с точкой входа <code class="inline">Main ()</code>:</p>
      ${codeBlock(`alc --init myapp
cd myapp
alc --build --run`, "bash", "Terminal")}

      <h2>Компиляция отдельного файла</h2>
      <p>Для одного файла манифест не нужен — <code class="inline">alc</code> разрешает зависимости по директивам <code class="inline">Use</code>:</p>
      ${codeBlock(`# Проверка синтаксиса, типов и borrow-правил без сборки #
alc Hello.alc --check

# Сборка нативного исполняемого файла #
alc Hello.alc ./hello
./hello

# Отключение проверок переполнения и деления на ноль (-O2) #
alc Hello.alc ./hello --fast

# Прогон встроенного набора тестов и stdlib #
alc --check-std --mem gc,own,arena
alc --test tests`, "bash", "Terminal")}

      <div class="callout">
        <div class="callout-title">Диагностика компилятора</div>
        <p>При ошибке <code>alc</code> печатает код (<code>E1xxx</code>–<code>E5xxx</code>), фрагмент строки, позицию и подсказку. Для IDE и CI доступен флаг <code>--diag json</code>:</p>
      </div>
      <div class="diag-box">
<span class="diag-err">error</span><span class="diag-gutter">[E3001]</span>: use of moved value 'a' (use 'Link' to borrow or '.Clone()' to copy)
 <span class="diag-gutter">--&gt;</span> MoveErr.alc:6:29
 <span class="diag-gutter"> |</span>
<span class="diag-gutter">6 |</span>     Terminal.OutLine(a.Count() As String)
 <span class="diag-gutter"> |</span>                      <span class="diag-err">^</span>
 <span class="diag-gutter"> |</span>
 <span class="diag-hint">= hint:</span> borrow with 'Link As T' or copy explicitly with '.Clone()'
      </div>

      <h2>Конструктор команд alc</h2>
      <div class="cli-builder">
        <div class="cli-controls">
          <div class="cli-field">
            <label for="cbMode">Режим</label>
            <select id="cbMode" onchange="updateCliBuilder()">
              <option value="file">Сборка файла</option>
              <option value="check">Проверка (--check)</option>
              <option value="proj">Сборка проекта (--build)</option>
              <option value="lib">Библиотека (.all / ALL2)</option>
              <option value="check-std">Проверка stdlib</option>
              <option value="test">Тесты (--test)</option>
              <option value="ir2">Дамп IR2 (--ir2)</option>
              <option value="fmt">Форматтер (--fmt -w)</option>
            </select>
          </div>
          <div class="cli-field">
            <label for="cbMem">Память (--mem)</label>
            <select id="cbMem" onchange="updateCliBuilder()">
              <option value="gc">gc (по умолчанию)</option>
              <option value="own">own</option>
              <option value="arena">arena</option>
            </select>
          </div>
          <div class="cli-field">
            <label for="cbTarget">Таргет (--target)</label>
            <select id="cbTarget" onchange="updateCliBuilder()">
              <option value="host">host</option>
              <option value="linux-x64">linux-x64</option>
              <option value="linux-arm64">linux-arm64</option>
              <option value="windows-x64">windows-x64</option>
              <option value="macos-arm64">macos-arm64</option>
            </select>
          </div>
        </div>
        <div class="cli-checks">
          <label><input type="checkbox" id="cbFast" onchange="updateCliBuilder()"> --fast (-O2)</label>
          <label><input type="checkbox" id="cbDbg" onchange="updateCliBuilder()"> -g (DWARF / PDB, x64)</label>
          <label><input type="checkbox" id="cbVerbose" onchange="updateCliBuilder()"> -v</label>
          <label><input type="checkbox" id="cbJson" onchange="updateCliBuilder()"> --diag json</label>
        </div>
        <div id="cbOut"></div>
      </div>
    `
  },

  projects: {
    group: "Введение",
    title: "Проекты и пакеты (.alp / .all)",
    lead: "Манифест .alp описывает сборку бинарников и мультирежимных библиотек .all в бинарном формате ALL2.",
    html: () => `
      <h2>Конфигурация .alp</h2>
      <p>Команда <code class="inline">alc --build</code> ищет в текущей директории <code class="inline">al.alp</code>, <code class="inline">project.alp</code>, <code class="inline">alc.alp</code> или единственный <code class="inline">.alp</code>-файл.</p>
      ${codeBlock(`# Alternative Language Project #
name=MyApp
version=1.0
type=binary
entry=src/Main.alc
output=bin/myapp
mem=gc
target=host
fast=false
debug=false
lib=vendor/mylib.all
embed=config.json=data/config.json
icon=assets/app.ico`, "ini", "myapp.alp")}

      <div class="table-wrap">
        <table>
          <thead><tr><th>Ключ</th><th>Значения</th><th>Назначение</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">name</code> / <code class="inline">version</code></td><td>Строки</td><td>Имя и версия проекта или библиотеки</td></tr>
            <tr><td><code class="inline">type</code></td><td><code class="inline">binary</code>, <code class="inline">library</code></td><td>Тип выходного артефакта (<code class="inline">shared</code> в v2 ещё не портирован)</td></tr>
            <tr><td><code class="inline">entry</code></td><td>Путь к <code class="inline">.alc</code></td><td>Точка входа для <code class="inline">type=binary</code></td></tr>
            <tr><td><code class="inline">file</code></td><td>Путь к <code class="inline">.alc</code></td><td>Исходники для <code class="inline">type=library</code></td></tr>
            <tr><td><code class="inline">file:&lt;modes&gt;</code></td><td>напр. <code class="inline">file:gc</code>, <code class="inline">file:own</code></td><td>Вариант файла только под указанные режимы памяти</td></tr>
            <tr><td><code class="inline">lib</code> / <code class="inline">dep</code></td><td>Путь к <code class="inline">.all</code> или папке</td><td>Дополнительный путь поиска библиотек</td></tr>
            <tr><td><code class="inline">output</code> / <code class="inline">out</code></td><td>Путь</td><td>Путь результата (по умолчанию <code class="inline">build/&lt;name&gt;</code>)</td></tr>
            <tr><td><code class="inline">mem</code></td><td><code class="inline">gc</code>, <code class="inline">own</code>, <code class="inline">arena</code> (для lib: список / <code class="inline">any</code> / <code class="inline">auto</code>)</td><td>Модель управления памятью</td></tr>
            <tr><td><code class="inline">target</code></td><td><code class="inline">host</code>, <code class="inline">linux-x64</code>, <code class="inline">linux-arm64</code>, <code class="inline">windows-x64</code>, <code class="inline">macos-arm64</code></td><td>Целевая платформа</td></tr>
            <tr><td><code class="inline">fast</code> / <code class="inline">debug</code></td><td><code class="inline">true</code> / <code class="inline">false</code></td><td>Включает <code class="inline">--fast</code> и <code class="inline">-g</code></td></tr>
            <tr><td><code class="inline">ondemand</code></td><td><code class="inline">true</code> / <code class="inline">false</code></td><td>Флаг метаданных библиотеки <code class="inline">.all</code></td></tr>
            <tr><td><code class="inline">embed</code></td><td><code class="inline">path</code> или <code class="inline">key=path</code></td><td>Упаковка файла или каталога в секцию <code class="inline">g_assets</code></td></tr>
            <tr><td><code class="inline">icon</code></td><td>Путь к <code class="inline">.ico</code></td><td>Иконка исполняемого файла Windows</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Библиотеки .all (формат ALL2)</h2>
      <p>Архив <code class="inline">.all</code> собирается в бинарный контейнер <strong>ALL2</strong>: таблица строк, сжатые LZSS потоки токенов v2, таблица символов для LSP, маски режимов памяти (<code class="inline">gc</code>/<code class="inline">own</code>/<code class="inline">arena</code>) и контрольная сумма FNV-32. Старые текстовые архивы <code class="inline">ALL1</code> продолжают поддерживаться на чтение.</p>
      <p>Если потребитель собирается в <code class="inline">--mem own</code> и подключает библиотеку с GC-паттернами (собранную в режиме <code class="inline">auto</code> / <code class="inline">gc,own,arena</code>), <code class="inline">AstTypeCheck</code> автоматически помечает её модули как GC-классы, а пользовательский код продолжает строго проверяться borrow-чекером. Если же архив явно собран только для <code class="inline">--mem gc</code>, подключение из <code class="inline">--mem own</code> вернёт ошибку.</p>
      ${codeBlock(`# Сборка библиотеки (по умолчанию mem=auto, проверка gc) #
alc --lib build/geometry.all geometry/Geometry.alc --name Geometry --version 1.0

# Явная мультирежимная сборка с разными вариантами файлов #
alc --lib build/dual.all Common.alc --gc gc/Impl.alc --own own/Impl.alc --name Dual

# Слияние однорежимных архивов в один мультирежимный #
alc --lib-merge build/merged.all part_gc.all part_own.all --name Merged --version 1.0

# Просмотр содержимого и доступных режимов #
alc --lib-info build/merged.all`, "bash", "Terminal")}

      <div class="callout warn">
        <div class="callout-title">Ограничение v2: разделяемые библиотеки (.als)</div>
        <p>Генерация разделяемых библиотек через <code>alc --shared</code> и <code>type=shared</code> в текущем v2-бэкенде ещё не портирована и завершается с кодом <code>2</code>.</p>
      </div>

      <h2>Встраивание ресурсов (--embed / Assets)</h2>
      <p>Файлы и каталоги встраиваются в секцию <code class="inline">g_assets</code> (формат <code class="inline">ALA1</code>) через флаг <code class="inline">--embed</code> или ключ <code class="inline">embed=</code> в <code class="inline">.alp</code>:</p>
      ${codeBlock(`Use Terminal
Use Assets

Class App {
	Main () {
		If (Assets.Exists("config.json")) {
			Terminal.OutLine(Assets.ReadText("config.json"))
		}
	}
}`, "al", "App.alc")}
      ${codeBlock(`alc App.alc build/app --embed config.json=data/config.json`, "bash", "Terminal")}
      <div class="callout warn">
        <div class="callout-title">Замечание о директиве Embed в коде</div>
        <p>Парсер принимает строку <code>Embed "path" As "key"</code> внутри <code>.alc</code>, но v2-пайплайн (<code>AstLower</code> / <code>Alc</code>) её пока не упаковывает — используйте <code>--embed</code> или <code>embed=</code> в <code>.alp</code>.</p>
      </div>
    `
  },

  syntax: {
    group: "Основы языка",
    title: "Синтаксис, типы и операторы",
    lead: "Статическая типизация с PascalCase-ключевыми словами, явным объявлением переменных через Set, приведением через As и автоматической инициализацией по умолчанию.",
    html: () => `
      <h2>Импорты и комментарии</h2>
      <ul>
        <li><code class="inline">Use Name</code> или <code class="inline">Use folder/Name</code> подключает класс, структуру, интерфейс или перечисление. При совпадении имён задавайте псевдоним: <code class="inline">Use folder/Name As MyAlias</code>.</li>
        <li>Комментарии заключаются в символы <code class="inline">#</code>: <code class="inline"># комментарий #</code>.</li>
        <li>Ключевые слова всегда в PascalCase (<code class="inline">If</code>, <code class="inline">For</code>, <code class="inline">Set</code>, <code class="inline">Return</code>, <code class="inline">Try</code>) — за строчные формы парсер выдаёт подсказку <code class="inline">E1004</code>.</li>
      </ul>

      <h2>Система типов</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Тип</th><th>Представление</th><th>Литералы и значение по умолчанию</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">Integer</code></td><td>32-bit signed</td><td><code class="inline">42</code>, <code class="inline">0xFF</code>, <code class="inline">0b1010</code> (по умолч. <code class="inline">0</code>)</td></tr>
            <tr><td><code class="inline">Long</code></td><td>64-bit signed</td><td><code class="inline">42L</code>, <code class="inline">0x1000L</code>, <code class="inline">0B1111L</code> (по умолч. <code class="inline">0L</code>)</td></tr>
            <tr><td><code class="inline">Float</code></td><td>32-bit IEEE-754</td><td><code class="inline">3.14F</code>, <code class="inline">1F</code> (по умолч. <code class="inline">0.0F</code>)</td></tr>
            <tr><td><code class="inline">Double</code></td><td>64-bit IEEE-754</td><td><code class="inline">3.14</code>, <code class="inline">1e-5</code>, <code class="inline">2D</code> (по умолч. <code class="inline">0.0</code>)</td></tr>
            <tr><td><code class="inline">Boolean</code></td><td>Логический</td><td><code class="inline">True</code>, <code class="inline">False</code> (по умолч. <code class="inline">False</code>)</td></tr>
            <tr><td><code class="inline">String</code></td><td>UTF-16 строка</td><td><code class="inline">"text"</code>, <code class="inline">"""multi"""</code> (по умолч. <code class="inline">""</code>)</td></tr>
            <tr><td><code class="inline">List As T</code></td><td>Динамический массив</td><td><code class="inline">[1, 2, 3]</code>, пустой <code class="inline">[]</code> при известном типе</td></tr>
            <tr><td><code class="inline">Map As K And V</code></td><td>Хеш-таблица</td><td><code class="inline">["a": 1]</code> (ключи: <code class="inline">String</code>, <code class="inline">Integer</code>, <code class="inline">Long</code>, <code class="inline">Boolean</code>, <code class="inline">Enum</code>)</td></tr>
            <tr><td><code class="inline">Func ...</code></td><td>Функция / замыкание</td><td><code class="inline">Func As Integer And String To Boolean</code>, <code class="inline">Func</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>Переменные, приведения и операторы</h2>
      <p>Поддерживаются словесные операторы <code class="inline">And</code> (<code class="inline">&amp;&amp;</code>), <code class="inline">Or</code> (<code class="inline">||</code>), <code class="inline">Not</code> (<code class="inline">!</code>), <code class="inline">Is</code> (<code class="inline">==</code>), <code class="inline">IsNot</code> (<code class="inline">!=</code>), побитовые <code class="inline">&amp;</code>, <code class="inline">|</code>, <code class="inline">^</code>, <code class="inline">~</code>, <code class="inline">&lt;&lt;</code>, <code class="inline">&gt;&gt;</code> и составные присваивания <code class="inline">+=</code>, <code class="inline">-=</code>, <code class="inline">*=</code>, <code class="inline">/=</code>, <code class="inline">&amp;=</code>, <code class="inline">|=</code>, <code class="inline">^=</code>.</p>
      ${codeBlock(`Set count As Integer = 10
Set big As Long = 3000000000L
Set text As String = count As String
Set parsed As Integer = "123" As Integer
Set ratio As Double = count / 2.0

Set ok As Boolean = (count > 0 And Not (count Is 99)) Or text IsNot "0"

Set sql As String = """
SELECT id, name
FROM users
"""`, "al", "SyntaxDemo.alc")}

      <div class="callout warn">
        <div class="callout-title">Проверки переполнения и деления на ноль</div>
        <p>В обычном режиме v2-кодогенератор проверяет переполнение <code>Integer</code> (<code>+</code>, <code>-</code>, <code>*</code>, унарный <code>-</code>, <code>MIN_INT / -1</code>), переполнение <code>MIN_LONG / -1</code>, а также деление и остаток на ноль (выбрасывая <code>Error</code>, перехватываемый через <code>Try/Catch</code>). Арифметика <code>Long</code> (<code>+</code>, <code>-</code>, <code>*</code>, унарный <code>-</code>) сейчас не проверяется на переполнение. Флаг <code>--fast</code> (<code>-O2</code>) отключает все проверки.</p>
      </div>
    `
  },

  "control-flow": {
    group: "Основы языка",
    title: "Управление потоком и ошибки",
    lead: "Условия If, циклы While и For/Range, сопоставление с образцом Match (включая When As) и исключения Try/Catch/Finally.",
    html: () => `
      <h2>Ветвления и циклы</h2>
      ${codeBlock(`If (x > 10 And x < 20) {
	Terminal.OutLine("medium")
} Else If (x >= 20) {
	Terminal.OutLine("large")
} Else {
	Terminal.OutLine("small")
}

For (i As Integer In Range(10, 0, -2)) {
	If (i == 4) Continue
	If (i == 2) Break
	Terminal.Out(i As String + " ")
}

For (pt As Link As Vector2F In points) {
	pt.X += 1.0F
}`, "al", "Loops.alc")}

      <h2>Match: значения и полиморфные типы</h2>
      <p><code class="inline">Match</code> поддерживает блочную форму (<code class="inline">When ... { ... }</code>), форму с двоеточием (<code class="inline">When ...:</code> / <code class="inline">Default:</code> / <code class="inline">Else:</code>) и сопоставление с типом класса или интерфейса через <code class="inline">When As Type var</code>:</p>
      ${codeBlock(`Match (status) {
	When 200, 201:
		Terminal.OutLine("OK")
	When 404:
		Terminal.OutLine("Not Found")
	Default:
		Terminal.OutLine("Other")
}

Match (shape) {
	When As Circle c {
		Terminal.OutLine("Circle r=" + c.R As String)
	}
	When As Square s {
		Terminal.OutLine("Square s=" + s.S As String)
	}
}`, "al", "MatchDemo.alc")}

      <h2>Исключения (Try / Catch / Finally / Throw)</h2>
      <p>Пользовательские ошибки наследуются от встроенного класса <code class="inline">Error</code> (поле <code class="inline">Message As String</code>). Блок <code class="inline">Finally</code> выполняется при выходе из <code class="inline">Try</code>, включая <code class="inline">Return</code>, <code class="inline">Break</code>, <code class="inline">Continue</code> и повторный проброс. Для неперехваченных ошибок и сигналов (Linux) печатается стектрейс по таблице <code class="inline">g_fn_table</code>.</p>
      ${codeBlock(`Class MyError By Error {
	Set Code As Public Integer = 0
}

Try {
	Set err As MyError
	err.Message = "bad input"
	err.Code = 42
	Throw err
} Catch (e As MyError) {
	Terminal.OutLine("MyError #" + e.Code As String + ": " + e.Message)
} Catch (e As Error) {
	Terminal.OutLine("Error: " + e.Message)
} Finally {
	Terminal.OutLine("cleanup")
}`, "al", "Errors.alc")}
    `
  },

  oop: {
    group: "Основы языка",
    title: "Классы, Struct, интерфейсы и Enum",
    lead: "Обычные классы копируются в gc/arena и перемещаются в own, Struct размещаются без заголовка vtable, а Link As T передаёт ссылку.",
    html: () => `
      <h2>Классы, интерфейсы и модификаторы</h2>
      <p>Для членов доступны модификаторы <code class="inline">Public</code>, <code class="inline">Private</code>, <code class="inline">Protected</code>, <code class="inline">Static</code>, <code class="inline">Override</code> и <code class="inline">Abstract</code>. Возвращаемый тип метода можно писать как до тела (<code class="inline">Foo () As Integer { ... }</code>), так и после (<code class="inline">Foo () { ... } As Integer</code>). Класс с <code class="inline">As Reference</code> не копируется по значению. Поддерживаются параметры по умолчанию и перегрузка методов по количеству и типам аргументов.</p>
      ${codeBlock(`Interface Named {
	Name () As String
}

Class Animal {
	Set Label As Public String = "animal"
	Speak () As Abstract String
} As Abstract

Class Dog By Animal Implements Named {
	Speak () { Return "Woof" } As Override String
	Name () { Return Label } As String
}`, "al", "OopDemo.alc")}

      <p>Проверка типа в рантайме выполняется оператором <code class="inline">x IsA Type</code> (поддерживает классы и интерфейсы), а безопасное понижение типа <code class="inline">a As Dog</code> при несовпадении бросает <code class="inline">Error("Invalid cast")</code>.</p>

      <h2>Unboxed Struct и перегрузка операторов</h2>
      <p><code class="inline">Struct</code> хранит поля линейно без 8-байтного указателя на vtable, не поддерживает наследование, интерфейсы и <code class="inline">Maybe Struct</code>:</p>
      ${codeBlock(`Struct Vec2F {
	Set X As Public Float = 0.0F
	Set Y As Public Float = 0.0F

	Make (x As Float, y As Float) {
		Set r As Vec2F
		r.X = x
		r.Y = y
		Return r
	} As Static Vec2F

	OpAdd (o As Vec2F) { Return Vec2F.Make(X + o.X, Y + o.Y) } As Vec2F
	OpNeg () { Return Vec2F.Make(-X, -Y) } As Vec2F
}`, "al", "Vec2F.alc")}

      <p>Имена перегружаемых операторов: <code class="inline">OpAdd</code>, <code class="inline">OpSub</code>, <code class="inline">OpMul</code>, <code class="inline">OpDiv</code>, <code class="inline">OpMod</code>, <code class="inline">OpEq</code>, <code class="inline">OpNe</code>, <code class="inline">OpLt</code>, <code class="inline">OpLe</code>, <code class="inline">OpGt</code>, <code class="inline">OpGe</code>, <code class="inline">OpBitAnd</code>, <code class="inline">OpBitOr</code>, <code class="inline">OpBitXor</code>, <code class="inline">OpShl</code>, <code class="inline">OpShr</code>, <code class="inline">OpNeg</code>, <code class="inline">OpBitNot</code>.</p>

      <h2>Перечисления (Enum)</h2>
      ${codeBlock(`Enum Color { Red, Green = 5, Blue }

Set c As Color = Color.Green
Set s As String = c.Name()              # "Green" #
Set n As Integer = c.Ordinal()          # 5 #
Set p As Color = Color.Parse("Blue")
Set f As Color = Color.FromOrdinal(0)   # Color.Red #
For (item As Color In Color.Values()) { ... }`, "al", "ColorDemo.alc")}
    `
  },

  "generics-lambdas": {
    group: "Основы языка",
    title: "Дженерики, Lambda и Maybe",
    lead: "Обобщённые классы и методы мономорфизируются в AstGen, замыкания упаковывают захваченные локалы в изменяемый box, а Maybe защищает от Null.",
    html: () => `
      <h2>Дженерики (Of T)</h2>
      <p>Каждая инстанциация обобщённого класса получает собственное имя и отдельные статические поля (например, <code class="inline">Counter_Integer</code> и <code class="inline">Counter_String</code>). Типовые аргументы методов выводятся из типов аргументов вызова.</p>
      ${codeBlock(`Class Pair Of A And B {
	Set First As Public A
	Set Second As Public B
}

Set p As Pair As String And Integer
p.First = "age"
p.Second = 42

Class Util {
	Swap Of T (items As Link As List As T, i As Integer, j As Integer) {
		Set tmp As T = items[i]
		items[i] = items[j]
		items[j] = tmp
	}
}`, "al", "Generics.alc")}

      <h2>Лямбды и замыкания</h2>
      <p>Захваченные переменные автоматически оборачиваются в общий heap-box, поэтому мутации видны как снаружи, так и внутри вложенных лямбд. В режиме <code class="inline">--mem own</code> замыкания и их окружения управляются атомарным подсчётом ссылок.</p>
      ${codeBlock(`Set limit As Integer = 10
Set pred As Func As Integer To Boolean = Lambda (x As Integer) As Boolean { Return x > limit }
limit = 20

Set filtered As List As Integer = Algorithm.Filter(numbers, pred)`, "al", "Lambdas.alc")}

      <h2>Maybe и сужение типов</h2>
      <ul>
        <li><code class="inline">x Otherwise fallback</code> — возвращает значение или запасной вариант, если <code class="inline">Null</code>.</li>
        <li><code class="inline">x As NotMaybe</code> — разворачивает значение или бросает <code class="inline">Error("Value is Null...")</code>.</li>
        <li><code class="inline">If (x IsNot Null)</code>, <code class="inline">If (x Is Null) Return</code> и <code class="inline">x != Null And ...</code> автоматически сужают <code class="inline">Maybe T</code> до <code class="inline">T</code>.</li>
      </ul>
      ${codeBlock(`Twice (v As Maybe Integer) {
	If (v Is Null) Return 0
	Return v * 2
} As Integer`, "al", "MaybeDemo.alc")}
    `
  },

  "memory-modes": {
    group: "Память и система",
    title: "Режимы памяти: gc, own, arena",
    lead: "Стратегия управления памятью выбирается флагом --mem без переписывания прикладного кода (подсистема AlMemory).",
    html: () => `
      <div class="tabs">
        <div class="tab-bar">
          <button class="tab-btn active" onclick="switchTab(this, 'mem-gc')">gc (по умолчанию)</button>
          <button class="tab-btn" onclick="switchTab(this, 'mem-own')">own (владение)</button>
          <button class="tab-btn" onclick="switchTab(this, 'mem-arena')">arena (арена)</button>
        </div>
        <div class="tab-pane active" id="mem-gc">
          <p><strong>Консервативный Mark-Sweep сборщик мусора</strong> (<code class="inline">AlMemory.GcAlloc</code> / <code class="inline">GcCollect</code>). Поддерживает многопоточный Stop-The-World через safepoints в прологах функций и заголовках циклов, а также <code class="inline">GcSafeEnter</code>/<code class="inline">GcSafeExit</code> вокруг блокирующих системных вызовов. Строки и <code class="inline">AllocNoScan</code>-буферы помечаются флагом <code class="inline">noscan</code>.</p>
          ${codeBlock(`Use Memory
Memory.SetGcThreshold(16777216L)
Memory.Collect()
Memory.Trim()
Terminal.OutLine("Live: " + Memory.LiveObjects() As String + ", Used: " + Memory.UsedBytes() As String)`, "al", "GcStats.alc")}
        </div>
        <div class="tab-pane" id="mem-own">
          <p><strong>Статическая проверка владения и заимствований:</strong> присваивание или передача по значению перемещает владеемый объект (<em>move</em>). Для заимствования используется <code class="inline">Link As T</code>, для копии — <code class="inline">.Clone()</code>. При выходе из области видимости, перезаписи или выбросе исключения генерируется детерминированный drop через <code class="inline">FreeOwn</code> → <code class="inline">AlMemory.OwnFree</code> (функции <code class="inline">v2_dr_*</code> и <code class="inline">dr_&lt;Class&gt;</code>), а для замыканий и boxed <code class="inline">Maybe</code> — атомарный подсчёт ссылок (<code class="inline">v2_clo_inc/dec</code>, <code class="inline">v2_box_dec</code>).</p>
          ${codeBlock(`Set a As List As Integer = [1, 2]
Set ref As Link As List As Integer = a   # заимствование (borrow) #
ref.Add(3)
Set copy As List As Integer = a.Clone()  # явная копия #
Set moved As List As Integer = a         # move: переменная 'a' перемещена #`, "al", "OwnMode.alc")}
        </div>
        <div class="tab-pane" id="mem-arena">
          <p><strong>Слэб-арена с откатом</strong> (<code class="inline">AlMemory.ArenaAlloc</code>): быстрое линейное выделение слэбами по <strong>1 МБ</strong> (крупные блоки получают собственный слэб) без сборщика мусора и деструкторов. Поддерживаются метки и частичный или полный сброс:</p>
          ${codeBlock(`Use Memory
Set mark As Long = Memory.ArenaMark()
For (i As Integer In Range(1000)) {
	Set tmp As List As Integer = [i, i + 1]
}
Memory.ArenaResetTo(mark)
# или Memory.ArenaReset() для полного сброса #`, "al", "ArenaDemo.alc")}
        </div>
      </div>

      <h2>Основные ошибки borrow-чекера (--mem own)</h2>
      <ul>
        <li><code class="inline">use of moved value 'a'</code> — переменная уже перемещена; используйте <code class="inline">Link</code> или <code class="inline">.Clone()</code>.</li>
        <li><code class="inline">cannot move 'a' while it is borrowed by a Link</code> / <code class="inline">cannot reassign 'a' while it is borrowed by a Link</code> — есть активная ссылка.</li>
        <li><code class="inline">cannot move 'a' inside a loop</code> — запрещён move внешней переменной внутри цикла.</li>
        <li><code class="inline">cannot move 'a' while it is captured by a Lambda</code> — переменная захвачена замыканием.</li>
        <li><code class="inline">cannot return a Link to local variable</code> / <code class="inline">Link 'r' cannot outlive borrowed local</code> — защита от висячих ссылок.</li>
        <li><code class="inline">cannot return a closure that captures a Link variable</code> — замыкание, захватившее <code class="inline">Link</code>, не может покинуть область видимости.</li>
      </ul>
      <p>Общую статистику во всех режимах возвращают <code class="inline">Memory.Mode()</code>, <code class="inline">UsedBytes()</code>, <code class="inline">FreedBytes()</code>, <code class="inline">LiveObjects()</code>, <code class="inline">Collections()</code> и <code class="inline">SlabCount()</code>.</p>
    `
  },

  "unsafe-simd": {
    group: "Память и система",
    title: "Unsafe, Simd и буферы",
    lead: "Прямой доступ к памяти, системные вызовы, FFI, атомарные операции, AVX2/FMA-векторизация и типизированные буферы.",
    html: () => `
      <h2>Unsafe и ручная память</h2>
      <p>Вызовы <code class="inline">Unsafe</code> компилируются напрямую в инструкции процессора и интринсики рантайма: <code class="inline">Load8/16/32/32S/64</code>, <code class="inline">Store8/16/32/64</code>, <code class="inline">AddressOf</code>, <code class="inline">AsString</code>, <code class="inline">DoubleBits</code>, <code class="inline">AsDouble</code>, <code class="inline">Sqrt</code>, <code class="inline">Syscall</code>, <code class="inline">CCall</code>/<code class="inline">CCallVar</code>, <code class="inline">WinCall</code>, <code class="inline">Import</code>, <code class="inline">DynSym</code>, <code class="inline">AtomicCas64</code>, <code class="inline">CpuPause</code>, <code class="inline">MemFence</code>, <code class="inline">FlushCode</code>, <code class="inline">Call0</code>, <code class="inline">CallAl</code>.</p>
      <p>Поверх слэб-аллокатора <code class="inline">AlHeap</code> (классы 16 Б – 64 КБ, крупные блоки напрямую через <code class="inline">AlOsPage.Alloc</code>) доступны <code class="inline">Memory.HeapAlloc</code>, <code class="inline">Memory.HeapAllocZero</code>, <code class="inline">Memory.HeapRealloc</code>, <code class="inline">Memory.HeapFree</code>, а также <code class="inline">Memory.PageAlloc</code> / <code class="inline">PageFree</code>.</p>

      <h2>Типизированные буферы</h2>
      <ul>
        <li><code class="inline">Float32Array</code> / <code class="inline">Int32Array</code> — непрерывные буферы для числовых вычислений и SIMD.</li>
        <li><code class="inline">ByteArray</code> (в <code class="inline">compiler/native</code>) — буфер байтов на <code class="inline">AlHeap</code> с <code class="inline">ZeroPadTo</code> и <code class="inline">AppendPtr</code>.</li>
        <li><code class="inline">ByteBuffer</code> — чтение/запись U8/U16/I32/I64/F32/F64 и файловый ввод-вывод.</li>
        <li><code class="inline">ByteData</code> — буфер поверх <code class="inline">Memory.AllocNoScan</code> с поиском подстрок ASCII и UTF-8 декодированием.</li>
        <li><code class="inline">StructArray</code> — массив упакованных записей произвольного stride (<code class="inline">PushVec3</code>, <code class="inline">PushMat4</code>, <code class="inline">GetF32/SetF32</code>).</li>
      </ul>

      <h2>Векторизация Simd (AVX2 / FMA)</h2>
      <p>На <code class="inline">x64</code> модуль <code class="inline">Simd</code> проверяет CPUID/OSXSAVE (<code class="inline">Simd.HasAvx2()</code>, <code class="inline">Simd.HasFma()</code>) и исполняет AVX2/FMA/SSE-ядра с автоматическим скалярным fallback на остальных архитектурах:</p>
      ${codeBlock(`Use Simd
Use Float32Array

Set a As Float32Array
Set b As Float32Array
Set out As Float32Array
a.Init(1024)
b.Init(1024)
out.Init(1024)

Simd.AddF32(a.Ptr(), b.Ptr(), out.Ptr(), 1024)
Simd.FmaF32(a.Ptr(), b.Ptr(), out.Ptr(), out.Ptr(), 1024)
Set dot As Float = Simd.DotF32(a.Ptr(), b.Ptr(), 1024)`, "al", "SimdDemo.alc")}
      <p>Также доступны пакетные матричные операции <code class="inline">Simd.Mat4Mul</code>, <code class="inline">Simd.Mat4MulBatch</code> и <code class="inline">Simd.Mat4TransformVec4Batch</code>.</p>
    `
  },

  "std-core": {
    group: "Стандартная библиотека",
    title: "Коллекции, текст, файлы и Math",
    lead: "Встроенные модули compiler/native и compiler/lib поставляются внутри бинарника alc без внешних зависимостей.",
    html: () => `
      <h2>Коллекции и Algorithm</h2>
      <ul>
        <li><code class="inline">List As T</code>: <code class="inline">Add</code>, <code class="inline">Get</code>, <code class="inline">Put</code>, <code class="inline">Insert</code>, <code class="inline">RemoveAt</code>, <code class="inline">Contains</code>, <code class="inline">Count</code>, <code class="inline">Clear</code>, <code class="inline">Clone</code>.</li>
        <li><code class="inline">Map As K And V</code>: <code class="inline">Put</code>, <code class="inline">Get</code>, <code class="inline">Find</code> (<code class="inline">Maybe V</code>), <code class="inline">Has</code>, <code class="inline">Remove</code>, <code class="inline">Keys</code>, <code class="inline">Count</code>, <code class="inline">Clear</code>, <code class="inline">Clone</code>.</li>
        <li><code class="inline">Collections/*</code>: <code class="inline">Stack</code>, <code class="inline">Queue</code>, <code class="inline">PriorityQueue</code>, <code class="inline">HashSet</code>, <code class="inline">Pair</code>, <code class="inline">Channel</code>.</li>
        <li><code class="inline">Algorithm</code>: <code class="inline">Swap</code>, <code class="inline">Reverse</code>, <code class="inline">Sort</code>, <code class="inline">SortBy</code>, <code class="inline">IndexOf</code>, <code class="inline">Contains</code>, <code class="inline">Min</code>, <code class="inline">Max</code>, <code class="inline">Sum</code>, <code class="inline">Repeat</code>, <code class="inline">Filter</code>, <code class="inline">Transform</code>, <code class="inline">Fold</code>, <code class="inline">Any</code>, <code class="inline">All</code>, <code class="inline">Count</code>, <code class="inline">ForEach</code>.</li>
      </ul>

      <h2>Строки и файловая система</h2>
      <p>Модули <code class="inline">Text</code>, <code class="inline">StringLib</code> (O(N)-реализации <code class="inline">Replace</code>, <code class="inline">ToUpper</code>, <code class="inline">ToLower</code>, <code class="inline">Repeat</code>, <code class="inline">PadLeft/Right</code>), <code class="inline">StringBuilder</code>, <code class="inline">File</code> (<code class="inline">ReadText</code>, <code class="inline">WriteText</code>, <code class="inline">AppendText</code>, <code class="inline">ReadLines</code>, <code class="inline">WriteLines</code>, <code class="inline">ReadBytes</code>, <code class="inline">WriteBytes</code>, <code class="inline">ReadPtr</code>, <code class="inline">WritePtr</code>, <code class="inline">Copy</code>, <code class="inline">Move</code>, <code class="inline">Delete</code>, <code class="inline">Size</code>, <code class="inline">SetExecutable</code>), <code class="inline">Directory</code> и <code class="inline">Path</code>:</p>
      ${codeBlock(`Use File
Use Path
Use StringBuilder

Set sb As StringBuilder
sb.Append("line 1").AppendLine("").Append("line 2")
File.WriteText(Path.Full("./out.txt"), sb.ToText())
Set lines As List As String = File.ReadLines("./out.txt")`, "al", "IoDemo.alc")}

      <h2>Математика, биты и векторы</h2>
      <p>Доступны <code class="inline">Math</code>, <code class="inline">MathI</code>, <code class="inline">MathL</code>, <code class="inline">MathF</code> (<code class="inline">Lerp</code>, <code class="inline">SmoothStep</code>, <code class="inline">SmootherStep</code>, <code class="inline">Wrap</code>, <code class="inline">PingPong</code>), <code class="inline">MathD</code>, <code class="inline">Bits</code>, <code class="inline">Random</code> (entropy ОС через <code class="inline">getrandom</code> / <code class="inline">BCryptGenRandom</code> / <code class="inline">arc4random</code>), а также unboxed-структуры <code class="inline">Vec2F</code>, <code class="inline">Vec3F</code>, <code class="inline">Vec4F</code>, <code class="inline">Mat4F</code> (<code class="inline">PerspectiveVulkan</code>, <code class="inline">OrthoVulkan</code>, <code class="inline">LookAt</code>) и классы <code class="inline">Vector2F/I</code>, <code class="inline">Vector3F/I</code>, <code class="inline">Vector4F/I</code>.</p>
    `
  },

  "std-data": {
    group: "Стандартная библиотека",
    title: "JSON, Regex, DateTime и UTF-8",
    lead: "Встроенные парсеры JSON и ISO-8601 дат, безопасный к ReDoS движок регулярных выражений PikeVM и класс Utf8.",
    html: () => `
      <h2>JSON (Json)</h2>
      <p>Поддерживает разбор с <code class="inline">\\uXXXX</code>-экранированием, точное разделение целых (<code class="inline">Long</code>) и чисел с плавающей точкой (<code class="inline">Double</code>), fluent-сеттеры и конвертацию в <code class="inline">Map</code>/<code class="inline">List</code>:</p>
      ${codeBlock(`Use Json

Set j As Json = Json.MakeObject()
Set u As Link As Json = j.SetString("name", "AL").SetInt("major", 2).SetBool("stable", True)
Set text As String = j.Stringify(True)

Set parsed As Json = Json.Parse("{\\"name\\":\\"AL\\\\u0021\\",\\"ok\\":true}")
Set name As String = parsed.GetString("name")`, "al", "JsonDemo.alc")}

      <h2>Регулярные выражения (Regex)</h2>
      <p>Движок на основе NFA / PikeVM (защищён от ReDoS): поддерживает группы захвата <code class="inline">(...)</code>, незахватывающие группы <code class="inline">(?:...)</code>, границы слов <code class="inline">\\b</code>/<code class="inline">\\B</code>, классы <code class="inline">\\d \\D \\w \\W \\s \\S</code>, квантификаторы <code class="inline">? * + {m,n}</code> и флаг <code class="inline">ignoreCase</code>:</p>
      ${codeBlock(`Use Regex

Set rx As Regex
rx.Compile("(\\\\w+)@(\\\\w+)\\\\.(\\\\w+)")
Set g As List As String = rx.MatchGroups("mail: alice@example.com!")
# g[0]="alice@example.com", g[1]="alice", g[2]="example", g[3]="com" #

Set ci As Regex
ci.CompileFlags("hello\\\\s+world", True)
Set hit As Boolean = ci.IsMatch("HeLLo   WoRLD")`, "al", "RegexDemo.alc")}

      <h2>DateTime и Utf8</h2>
      <ul>
        <li><code class="inline">DateTime</code>: <code class="inline">Now(offsetMinutes)</code>, <code class="inline">FromUnixMs</code>, <code class="inline">ToUnixMs</code>, <code class="inline">ParseIso</code>, <code class="inline">FormatIso(includeMillis)</code>, <code class="inline">DayOfWeek</code>, <code class="inline">AddSeconds</code>, <code class="inline">AddDays</code>, <code class="inline">IsLeapYear</code>, <code class="inline">DaysInMonth</code>.</li>
        <li><code class="inline">Utf8</code>: хранение UTF-8 на <code class="inline">AlHeap</code> (<code class="inline">FromString</code>, <code class="inline">ToString</code>, <code class="inline">ByteLen</code>, <code class="inline">CodepointCount</code>, <code class="inline">ByteAt</code>, <code class="inline">Concat</code>, <code class="inline">SliceBytes</code>, <code class="inline">Equals</code>, <code class="inline">Free</code>).</li>
      </ul>
      ${codeBlock(`Use DateTime
Use Utf8

Set dt As DateTime = DateTime.ParseIso("2026-12-29T21:41:00+02:00")
Set next As String = dt.AddDays(3).FormatIso()  # "2027-01-01T21:41:00+02:00" #

Set s As Utf8 = Utf8.FromString("Привет AL!")
Set bytes As Integer = s.ByteLen()              # 16 #
s.Free()`, "al", "DateUtf8Demo.alc")}
    `
  },

  "std-concurrency": {
    group: "Стандартная библиотека",
    title: "Потоки, синхронизация и процессы",
    lead: "Нативные потоки ОС на linux-x64, linux-arm64, windows-x64 и macos-arm64 с интеграцией в GC, примитивами синхронизации и управлением процессами.",
    html: () => `
      <h2>Потоки и примитивы синхронизации</h2>
      <p>Реализованы поверх <code class="inline">clone</code>/<code class="inline">futex</code> (Linux), <code class="inline">CreateThread</code>/<code class="inline">WaitOnAddress</code> (Windows) и <code class="inline">pthread_*</code> (macOS arm64).</p>
      <ul>
        <li><code class="inline">Thread</code>: <code class="inline">IsSupported</code>, <code class="inline">ActiveCount</code>, <code class="inline">CpuCount</code>, <code class="inline">Sleep</code>, <code class="inline">Yield</code>, <code class="inline">Spawn</code>, <code class="inline">SpawnArg</code>, <code class="inline">Join</code>, <code class="inline">WaitMs</code>, <code class="inline">HasError</code>, <code class="inline">ErrorMessage</code>.</li>
        <li><code class="inline">Mutex</code>, <code class="inline">CondVar</code>, <code class="inline">AtomicLong</code>, <code class="inline">WaitGroup</code>, <code class="inline">RwLock</code>.</li>
        <li><code class="inline">Collections/Channel</code>: потокобезопасный канал (<code class="inline">Init(cap)</code>, <code class="inline">Send</code>, <code class="inline">TrySend</code>, <code class="inline">Recv</code>, <code class="inline">TryRecv</code>, <code class="inline">Close</code>, <code class="inline">IsClosed</code>, <code class="inline">Count</code>).</li>
      </ul>
      ${codeBlock(`Use Terminal
Use Thread
Use WaitGroup
Use AtomicLong
Use Collections/Channel

Class Concurrent {
	Main () {
		If (Not Thread.IsSupported()) Return
		Set ch As Channel As Integer
		ch.Init(8)
		Set sum As AtomicLong
		Set wg As WaitGroup
		wg.Add(1)

		Set prod As Thread = Thread.Spawn(Lambda () {
			For (i As Integer In Range(1, 11)) {
				Set ok As Boolean = ch.Send(i)
			}
			ch.Close()
			wg.Done()
		})

		While (True) {
			Set v As Maybe Integer = ch.Recv()
			If (v Is Null) Break
			Set u As Long = sum.Add((v As NotMaybe) As Long)
		}
		wg.Wait()
		prod.Join()
		Terminal.OutLine("sum=" + sum.Get() As String)
	}
}`, "al", "Concurrent.alc")}

      <h2>Процессы: Process, ProcessJob и PipeProcess</h2>
      <ul>
        <li><code class="inline">Process.Exec(exe, args, outBox)</code> — прямой запуск без shell (безопасен от инъекций), вывод до 16 МБ. Также есть <code class="inline">RunShell</code>, <code class="inline">LastExit</code>, <code class="inline">LastOutput</code>, <code class="inline">Quote</code>.</li>
        <li><code class="inline">ProcessJob</code> — фоновая команда в отдельном потоке с <code class="inline">Poll()</code>, <code class="inline">RunningMs()</code>, <code class="inline">Cancel()</code> и <code class="inline">Wait()</code>.</li>
        <li><code class="inline">PipeProcess</code> — интерактивный двунаправленный процесс (<code class="inline">Start</code>, <code class="inline">WriteText</code>, <code class="inline">ReadBytes</code>, <code class="inline">DecodeUtf8</code>, <code class="inline">IsAlive</code>, <code class="inline">Stop</code>).</li>
      </ul>
      ${codeBlock(`Use Terminal
Use ProcessJob

Set job As ProcessJob
Set ok As Boolean = job.Start("echo hello", 1, "demo", 1)
job.Wait()
Terminal.OutLine("exit=" + job.ExitCode As String + " out=" + job.Output.Trim())`, "al", "BgJob.alc")}
    `
  },

  "std-network": {
    group: "Стандартная библиотека",
    title: "Сокеты, TLS и HTTP",
    lead: "TCP/UDP сокеты (IPv4 и IPv6) на Linux, Windows и macOS, динамический TLS через OpenSSL/LibreSSL и встроенные HttpClient / HttpServer.",
    html: () => `
      <h2>Socket (IPv4 / IPv6 и DNS)</h2>
      <p>Реализован через прямые системные вызовы на Linux (с собственным DNS-клиентом поверх <code class="inline">/etc/hosts</code> и <code class="inline">/etc/resolv.conf</code>), Winsock2 на Windows и <code class="inline">libSystem.B.dylib</code> (<code class="inline">getaddrinfo</code>) на macOS. Поддерживаются <code class="inline">Poll</code>, <code class="inline">PollMany</code>, таймауты, <code class="inline">SetNoDelay</code>, <code class="inline">SetKeepAlive</code>, <code class="inline">SetReusePort</code> и неблокирующий режим.</p>
      ${codeBlock(`Use Socket

Set srv As Socket = Socket.TcpListen("127.0.0.1", 8080)
Set client As Maybe Socket = srv.AcceptClient()
If (client IsNot Null) {
	Set msg As String = client.RecvText(4096)
	Set sent As Integer = client.SendText("HTTP/1.1 200 OK\\r\\nContent-Length: 2\\r\\n\\r\\nOK")
	client.Shutdown()
}
srv.Shutdown()`, "al", "TcpServer.alc")}

      <h2>TlsSocket</h2>
      <p><code class="inline">TlsSocket</code> динамически загружает <code class="inline">libssl</code> (OpenSSL / LibreSSL) при наличии в системе (<code class="inline">TlsSocket.IsAvailable()</code>) и поддерживает SNI, проверку сертификата и серверную обёртку <code class="inline">WrapServer</code>:</p>
      ${codeBlock(`Use TlsSocket

If (TlsSocket.IsAvailable()) {
	Set tls As TlsSocket = TlsSocket.Connect("example.com", 443, True, 10000)
	Set ok As Boolean = tls.SendAllText("GET / HTTP/1.1\\r\\nHost: example.com\\r\\nConnection: close\\r\\n\\r\\n")
	Set reply As String = tls.RecvText(4096)
	tls.Shutdown()
}`, "al", "TlsDemo.alc")}

      <h2>HttpClient и HttpServer</h2>
      <p><code class="inline">HttpClient</code> поддерживает HTTP/HTTPS, редиректы (301/302/303/307/308), <code class="inline">Transfer-Encoding: chunked</code>, <code class="inline">PostJson</code> и <code class="inline">resp.Json()</code>. <code class="inline">HttpServer</code> предоставляет <code class="inline">Listen</code>, <code class="inline">AcceptOne(timeoutMs)</code>, <code class="inline">RespondText</code>, <code class="inline">RespondJson</code> и <code class="inline">RespondJsonObj</code>:</p>
      ${codeBlock(`Use HttpServer
Use HttpRequest
Use HttpClient
Use HttpResponse

Set srv As HttpServer = HttpServer.Listen("127.0.0.1", 19700, 8)
# В отдельном потоке: #
Set reqM As Maybe HttpRequest = srv.AcceptOne(3000)
If (reqM IsNot Null) {
	Set req As HttpRequest = reqM As NotMaybe
	srv.RespondText(req, 200, "path=" + req.Path)
}

# Клиент: #
Set resp As HttpResponse = HttpClient.Get("http://127.0.0.1:19700/hello", 3000)
If (resp.Ok()) Terminal.OutLine(resp.Body)
srv.Close()`, "al", "HttpDemo.alc")}
    `
  },

  "cli-reference": {
    group: "Инструменты и компилятор",
    title: "Справочник CLI (alc)",
    lead: "Актуальные команды и флаги, реализованные в compiler/Alc.alc.",
    html: () => `
      <h2>Команды</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Команда</th><th>Назначение</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">alc &lt;Main.alc&gt; &lt;out&gt; [opts]</code></td><td>Сборка нативного исполняемого файла</td></tr>
            <tr><td><code class="inline">alc &lt;Main.alc&gt; --check [opts]</code></td><td>Проверка типов и владения без генерации бинарника</td></tr>
            <tr><td><code class="inline">alc --init [name] [dir]</code></td><td>Создание стартового <code class="inline">.alp</code>-проекта</td></tr>
            <tr><td><code class="inline">alc --build [opts]</code> / <code class="inline">alc &lt;file.alp&gt;</code></td><td>Сборка проекта (<code class="inline">--run</code>, <code class="inline">--check</code>, <code class="inline">-o</code>, <code class="inline">--target</code>, <code class="inline">--mem</code>, <code class="inline">--icon</code>, <code class="inline">--gui</code>)</td></tr>
            <tr><td><code class="inline">alc --project &lt;file.alp&gt; [opts]</code></td><td>Явный запуск сборки указанного <code class="inline">.alp</code>-файла</td></tr>
            <tr><td><code class="inline">alc --project-info &lt;file.alp&gt;</code></td><td>Печать конфигурации проекта</td></tr>
            <tr><td><code class="inline">alc --test [dir|file] [--filter s] [--jobs N]</code></td><td>Запуск нативного тест-раннера</td></tr>
            <tr><td><code class="inline">alc --check-std [root] [--mem modes]</code></td><td>Проверка <code class="inline">compiler/native</code> и <code class="inline">compiler/lib</code></td></tr>
            <tr><td><code class="inline">alc --lib &lt;out.all&gt; &lt;files...&gt;</code></td><td>Упаковка архива ALL2 (<code class="inline">--name</code>, <code class="inline">--version</code>, <code class="inline">--mem</code>, <code class="inline">--gc/--own/--arena</code>, <code class="inline">-L</code>, <code class="inline">--no-check</code>)</td></tr>
            <tr><td><code class="inline">alc --lib-merge &lt;out.all&gt; &lt;in...&gt;</code></td><td>Слияние архивов <code class="inline">.all</code> (<code class="inline">--name</code>, <code class="inline">--version</code>)</td></tr>
            <tr><td><code class="inline">alc --lib-info &lt;lib.all&gt;</code></td><td>Вывод формата, модулей и поддерживаемых режимов памяти</td></tr>
            <tr><td><code class="inline">alc --fmt [-w] &lt;file.alc&gt;</code></td><td>Форматирование файла (с <code class="inline">-w</code> перезаписывает на месте)</td></tr>
            <tr><td><code class="inline">alc --lsp [root]</code></td><td>Встроенный Language Server (JSON-RPC 2.0 stdio)</td></tr>
            <tr><td><code class="inline">alc --ast &lt;file.alc&gt;</code></td><td>Дамп AST одного файла</td></tr>
            <tr><td><code class="inline">alc --ir2 &lt;file.alc&gt;</code></td><td>Дамп IR2 после <code class="inline">IrOpt2</code> (поддерживает <code class="inline">--fast</code>)</td></tr>
            <tr><td><code class="inline">alc --check-v2 &lt;file.alc&gt; [--mem m]</code></td><td>Проверка одного файла без загрузчика</td></tr>
            <tr><td><code class="inline">alc --bench-v2 &lt;file.alc&gt;</code></td><td>Замер AST + IrOpt2 + кодогенерации x64</td></tr>
            <tr><td><code class="inline">alc --v2-x64 &lt;file.alc&gt;</code></td><td>Сборка одного файла в память (статистика vregs/spills)</td></tr>
            <tr><td><code class="inline">alc --v2-x64-bin</code> / <code class="inline">--v2-arm64-bin</code></td><td>Сборка с минимальным или полным рантаймом (<code class="inline">--real-rt</code>)</td></tr>
            <tr><td><code class="inline">alc --ide [dir|file] [...]</code></td><td>Запуск внешней утилиты <code class="inline">alide</code> / <code class="inline">alide.exe</code></td></tr>
            <tr><td><code class="inline">alc --spirv &lt;K.alc&gt; &lt;out.spv&gt; [...]</code></td><td>Запуск внешней утилиты <code class="inline">alspirv</code> / <code class="inline">alspirv.exe</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>Флаги</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Флаг</th><th>Описание</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">--target &lt;os-arch&gt;</code></td><td><code class="inline">linux-x64</code>, <code class="inline">linux-arm64</code>, <code class="inline">windows-x64</code>, <code class="inline">macos-arm64</code> (по умолч. host)</td></tr>
            <tr><td><code class="inline">--mem &lt;mode&gt;</code></td><td>Модель памяти: <code class="inline">gc</code>, <code class="inline">own</code> или <code class="inline">arena</code></td></tr>
            <tr><td><code class="inline">--fast</code>, <code class="inline">-O2</code></td><td>Отключает проверки переполнения/деления на 0 и включает оптимизации <code class="inline">mul → shl</code></td></tr>
            <tr><td><code class="inline">-g</code>, <code class="inline">--debug</code></td><td>Отладочная информация DWARF (Linux) / PDB (Windows) — сейчас только для <code class="inline">x64</code></td></tr>
            <tr><td><code class="inline">-L</code>, <code class="inline">--lib-dir &lt;dir&gt;</code></td><td>Дополнительный каталог поиска библиотек</td></tr>
            <tr><td><code class="inline">--embed &lt;path|key=path&gt;</code></td><td>Встраивание файла или папки в секцию <code class="inline">g_assets</code></td></tr>
            <tr><td><code class="inline">--diag &lt;text|json&gt;</code></td><td>Формат диагностик (по умолч. <code class="inline">text</code>)</td></tr>
            <tr><td><code class="inline">-v</code> / <code class="inline">--verbose</code>, <code class="inline">-q</code> / <code class="inline">--quiet</code></td><td>Подробный или тихий вывод</td></tr>
            <tr><td><code class="inline">--color</code> / <code class="inline">--no-color</code></td><td>Управление ANSI-цветами (учитывает <code class="inline">NO_COLOR</code> и <code class="inline">TERM=dumb</code>)</td></tr>
            <tr><td><code class="inline">--icon &lt;file.ico&gt;</code> / <code class="inline">--gui</code></td><td>Иконка и GUI-подсистема для Windows PE+</td></tr>
            <tr><td><code class="inline">-h</code>, <code class="inline">--help</code></td><td>Вывод справки</td></tr>
          </tbody>
        </table>
      </div>

      <div class="callout warn">
        <div class="callout-title">Отличия от старого v1 CLI</div>
        <p>Команды <code>--shared</code> (код <code>2</code>), <code>--version</code>, <code>--ir</code> и <code>--ir-func</code> в v2 не реализованы. Флаги <code>--no-cache</code>, <code>--read-only-cache</code>, <code>--strict-null</code> и <code>--no-strict-null</code> принимаются как no-op для совместимости.</p>
      </div>
    `
  },

  "testing-fmt": {
    group: "Инструменты и компилятор",
    title: "Тест-раннер и форматтер",
    lead: "Встроенный многопоточный TestRunner запускает матрицу тестов по режимам памяти и флагам компилятора, а AlFormat выравнивает отступы.",
    html: () => `
      <h2>Нативный тест-раннер (alc --test)</h2>
      <p>Раннер (<code class="inline">compiler/tooling/TestRunner.alc</code>) рекурсивно обходит каталог, находит файлы с директивами <code class="inline">@expect</code>, автоматически подключает <code class="inline">-L tests/common</code> (класс <code class="inline">Assert</code>), передаёт путь к себе в переменную среды <code class="inline">AL_COMPILER</code> и при <code class="inline">&gt;= 8</code> кейсах запускает до <code class="inline">min(CpuCount, 8)</code> потоков.</p>
      ${codeBlock(`# @expect pass #
# @modes gc,own,arena #
# @flags default,--fast,-g #
# @os linux,macos #
Use Assert

Class SampleTest {
	Main () {
		Assert.Eq(2 + 2, 4, "math ok")
		Assert.Done()
	}
}`, "al", "tests/SampleTest.alc")}

      <ul>
        <li><code class="inline">@expect</code>: <code class="inline">pass</code>, <code class="inline">compile_err</code> или <code class="inline">runtime_err</code>.</li>
        <li><code class="inline">@modes</code>: список режимов через запятую (по умолчанию <code class="inline">gc</code>).</li>
        <li><code class="inline">@flags</code>: список флагов через запятую (по умолчанию <code class="inline">default</code>).</li>
        <li><code class="inline">@err_contains</code>: проверяемая подстрока в выводе ошибки (для <code class="inline">compile_err</code> и <code class="inline">runtime_err</code>).</li>
        <li><code class="inline">@os</code>: фильтр по ОС (<code class="inline">linux</code>, <code class="inline">macos</code>, <code class="inline">windows</code>).</li>
      </ul>
      ${codeBlock(`alc --test tests
alc --test tests/03_memory --filter Own --jobs 4`, "bash", "Terminal")}

      <h2>Форматтер (alc --fmt)</h2>
      <p>Утилита <code class="inline">AlFormat</code> нормализует переводы строк и табуляцию по глубине фигурных скобок с учётом строковых литералов, многострочных <code class="inline">"""..."""</code> и комментариев <code class="inline">#...#</code>:</p>
      ${codeBlock(`alc --fmt src/Main.alc       # вывод в stdout #
alc --fmt -w src/Main.alc    # перезапись файла на месте #`, "bash", "Terminal")}
    `
  },

  "lsp-tools": {
    group: "Инструменты и компилятор",
    title: "LSP-сервер и внешние утилиты",
    lead: "Language Server al-lsp встроен прямо в бинарник alc, а команды --ide и --spirv делегируют вызов внешним исполняемым файлам.",
    html: () => `
      <h2>Встроенный LSP-сервер (alc --lsp)</h2>
      <p>Реализован в <code class="inline">compiler/Server.alc</code> поверх протокола JSON-RPC 2.0 (stdio с заголовком <code class="inline">Content-Length</code>) и поддерживает инкрементальную синхронизацию документов (<code class="inline">textDocumentSync: 2</code>) с кэшированием AST:</p>
      <ul>
        <li><code class="inline">publishDiagnostics</code> — живые ошибки с кодами, подсказками и диапазонами при открытии, изменении и сохранении.</li>
        <li><code class="inline">completionProvider</code> — автодополнение ключевых слов, классов и членов после <code class="inline">.</code> с выводом типов из AST.</li>
        <li><code class="inline">signatureHelpProvider</code> — подсказка сигнатур функций по триггерам <code class="inline">(</code> и <code class="inline">,</code>.</li>
        <li><code class="inline">hoverProvider</code>, <code class="inline">definitionProvider</code>, <code class="inline">documentSymbolProvider</code>, <code class="inline">workspaceSymbolProvider</code>.</li>
        <li><code class="inline">referencesProvider</code> и <code class="inline">renameProvider</code> — с локальным AST-скоупингом для локальных переменных и параметров.</li>
        <li><code class="inline">codeActionProvider</code> — quickfix для добавления отсутствующего <code class="inline">Use ...</code> и исправления строчных ключевых слов.</li>
        <li><code class="inline">documentFormattingProvider</code> — форматирование через <code class="inline">AlFormat</code>.</li>
      </ul>
      ${codeBlock(`alc --lsp /path/to/project`, "bash", "Terminal")}

      <h2>Внешние утилиты (--ide и --spirv)</h2>
      <p>Флаги <code class="inline">alc --ide [dir|file] [...]</code> и <code class="inline">alc --spirv &lt;Kernel.alc&gt; &lt;out.spv&gt; [...]</code> не встроены в бинарник <code class="inline">alc</code>: они ищут рядом с компилятором (или в <code class="inline">PATH</code>) отдельные исполняемые файлы <code class="inline">alide</code> / <code class="inline">alide.exe</code> и <code class="inline">alspirv</code> / <code class="inline">alspirv.exe</code> и запускают их через <code class="inline">Process.Exec</code>.</p>
    `
  },

  "compiler-arch": {
    group: "Инструменты и компилятор",
    title: "Архитектура компилятора v2",
    lead: "Компилятор alc написан на самом AL (self-hosted), использует AST-фронтенд, регистровый IR2 и собственные бэкенды/линкеры без внешних инструментов.",
    html: () => `
      <h2>Этапы компиляции</h2>
      <ol>
        <li><strong>Frontend (<code class="inline">compiler/frontend/</code>):</strong> <code class="inline">Lexer</code> → <code class="inline">AstParser</code> → <code class="inline">AstNode</code> / <code class="inline">AstKind</code> → <code class="inline">AstLoader</code> (разрешение <code class="inline">Use</code>, архивов <code class="inline">ALL2</code>/<code class="inline">ALL1</code>, шаблонов дженериков) → <code class="inline">AstLayout</code> (раскладка классов/структур, vtable, itable, перегрузки) → <code class="inline">AstTypeCheck</code> (строгая типизация, <code class="inline">Maybe</code>, видимость, borrow/move-анализ для <code class="inline">--mem own</code>, автопометка GC-модулей) → <code class="inline">AstGen</code> (мономорфизация).</li>
        <li><strong>IR2 и оптимизатор:</strong> <code class="inline">AstLower</code> строит регистровый <code class="inline">IrModule</code> / <code class="inline">IrFunc</code> / <code class="inline">IrBlock</code> / <code class="inline">IrInst</code> / <code class="inline">IrOp</code> (плюс хелперы enum, <code class="inline">new_*</code>/<code class="inline">cp_*</code>/<code class="inline">dr_*</code>, RC-хелперы для замыканий и boxed <code class="inline">Maybe</code>, <code class="inline">v2_cl_*</code>/<code class="inline">v2_dr_*</code> и safepoints; для тестов есть интерпретатор <code class="inline">Ir2Interp</code>). <code class="inline">IrOpt2</code> выполняет до 3 проходов constant folding, алгебраических упрощений, <code class="inline">mul → shl</code>, локального CSE, DCE, удаления мёртвых слотов, свёртки константных переходов, удаления недостижимых блоков и promotion single-def слотов. <code class="inline">IrRegAlloc</code> распределяет регистры линейным сканированием с продлением интервалов в циклах.</li>
        <li><strong>Кодогенераторы (<code class="inline">compiler/arch/</code>):</strong> базовый <code class="inline">Arch</code> и два нативных бэкенда — <code class="inline">RegCodegenX64</code> (<code class="inline">linux-x64</code>, <code class="inline">windows-x64</code>; слияние сравнений с переходами, AVX2/FMA SIMD-стабы, трекинг <code class="inline">LinePos</code>/<code class="inline">FnStarts</code>/<code class="inline">FnEnds</code>) и <code class="inline">RegCodegenA64</code> (<code class="inline">linux-arm64</code>, <code class="inline">macos-arm64</code>; дальние переходы <code class="inline">BcondFar</code>, сброс I-cache <code class="inline">al_v2_flush_code</code>).</li>
        <li><strong>Линкеры (<code class="inline">compiler/linker/</code>):</strong> <code class="inline">Linker</code> (статические и динамические ELF64), <code class="inline">Pe</code> (PE+ с импортами, иконками и релокациями), <code class="inline">MachO</code> (Mach-O arm64 с ad-hoc SHA-256 подписью <code class="inline">LC_CODE_SIGNATURE</code> через <code class="inline">Sha256</code>), <code class="inline">Dwarf</code> (ELF DWARF4, сейчас только x64) и <code class="inline">Pdb</code> (MSF 7.0 / CodeView, сейчас только x64; таблица локальных переменных пока не заполняется).</li>
        <li><strong>Рантайм (<code class="inline">compiler/native/</code>):</strong> <code class="inline">AlRuntime</code>, <code class="inline">AlMemory</code> (GC + Own + Arena), <code class="inline">AlHeap</code>, <code class="inline">AlThread</code>, <code class="inline">AlNetUtil</code> и платформенные адаптеры <code class="inline">AlLinux</code> (прямые syscalls), <code class="inline">AlWindows</code> (Win32/Winsock2/bcrypt IAT) и <code class="inline">AlDarwin</code> (<code class="inline">libSystem.B.dylib</code> через <code class="inline">dlopen</code>/<code class="inline">dlsym</code>).</li>
      </ol>

      <h2>Кеширование</h2>
      <p>В каталоге <code class="inline">.alcache/</code> сохраняется только упакованный <code class="inline">ALL2</code>-блоб стандартной библиотеки (<code class="inline">embedded_std_v3_*.bin</code>), индексируемый по хешу содержимого файлов <code class="inline">compiler/native</code> и <code class="inline">compiler/lib</code>. По-функциональный инкрементальный кеш v1 в v2 пока не перенесён.</p>
    `
  }
};

// === 5. Navigation, TOC & Interactive Widgets ===
let currentPageId = "overview";
const flatOrder = SECTIONS.flatMap(g => g.items);

function renderPipelineCase(key) {
  const c = PIPELINE_CASES[key] || PIPELINE_CASES.hello;
  const meta = document.getElementById("pipeMeta");
  const split = document.getElementById("pipeSplit");
  if (!meta || !split) return;
  meta.textContent = c.target;
  split.innerHTML = `
    <div class="pipe-pane">
      <div class="pipe-pane-hdr"><span>${escHtml(c.file)}</span><span>Исходник AL</span></div>
      <pre><code>${highlightAL(c.al)}</code></pre>
    </div>
    <div class="pipe-pane">
      <div class="pipe-pane-hdr"><span>${escHtml(c.pane)}</span><span>AstLower / IrOpt2</span></div>
      <pre><code>${highlightIR(c.ir)}</code></pre>
    </div>
  `;
}

function switchPipeline(key, btn) {
  document.querySelectorAll("#pipeTabs .pipe-btn").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  renderPipelineCase(key);
}

function renderSidebar() {
  const sb = document.getElementById("sidebar");
  sb.innerHTML = SECTIONS.map(sec => `
    <div class="sidebar-group">
      <div class="sidebar-title">${sec.group}</div>
      <div class="sidebar-list">
        ${sec.items.map(it => `
          <button class="sidebar-link ${it.id === currentPageId ? 'active' : ''}" onclick="navigate('${it.id}')">${it.title}</button>
        `).join("")}
      </div>
    </div>
  `).join("");
}

function updateTopNavActive() {
  document.querySelectorAll("#topNav button").forEach(b => {
    b.classList.toggle("active", b.dataset.nav === currentPageId);
  });
}

function renderToc() {
  const toc = document.getElementById("toc");
  const art = document.getElementById("article");
  const headers = [...art.querySelectorAll("h2, h3")].filter(h => !h.closest(".index-block"));
  if (!headers.length) { toc.innerHTML = ""; return; }
  headers.forEach((h, idx) => {
    if (!h.id) h.id = "sec-" + idx + "-" + h.textContent.toLowerCase().replace(/[^a-zа-яё0-9]+/gi, "-");
  });
  toc.innerHTML = `<div class="toc-title">На этой странице</div>` +
    headers.map(h => `<a href="#${currentPageId}" class="${h.tagName === 'H3' ? 'h3' : ''}" data-target="${h.id}" onclick="event.preventDefault(); document.getElementById('${h.id}').scrollIntoView({behavior:'smooth'});">${escHtml(h.textContent)}</a>`).join("");
}

function navigate(id, pushHash = true) {
  if (!PAGES[id]) id = "overview";
  currentPageId = id;
  if (pushHash && location.hash !== "#" + id) {
    history.pushState(null, "", "#" + id);
  }
  const page = PAGES[id];
  const idx = flatOrder.findIndex(x => x.id === id);
  const prev = idx > 0 ? flatOrder[idx - 1] : null;
  const next = idx < flatOrder.length - 1 ? flatOrder[idx + 1] : null;

  const art = document.getElementById("article");
  art.innerHTML = `
    <div class="breadcrumbs">
      <span>AL</span> <span>/</span> <span>${page.group}</span> <span>/</span> <span class="cur">${page.title}</span>
    </div>
    <h1>${page.title}</h1>
    <p class="lead">${page.lead}</p>
    ${page.html()}
    <div class="pager">
      ${prev ? `<button class="pager-btn" onclick="navigate('${prev.id}')"><span class="pager-dir">${svgIcon('arrowLeft')} Предыдущая</span><span class="pager-title">${prev.title}</span></button>` : `<div></div>`}
      ${next ? `<button class="pager-btn next" onclick="navigate('${next.id}')"><span class="pager-dir">Следующая ${svgIcon('arrowRight')}</span><span class="pager-title">${next.title}</span></button>` : `<div></div>`}
    </div>
  `;

  renderSidebar();
  updateTopNavActive();
  renderToc();
  if (id === "overview") renderPipelineCase("hello");
  if (id === "quickstart") updateCliBuilder();
  document.getElementById("sidebar").classList.remove("open");
  window.scrollTo({ top: 0, behavior: "instant" });
  updateTocSpy();
}

function updateTocSpy() {
  const links = [...document.querySelectorAll("#toc a")];
  if (!links.length) return;
  let active = links[0].dataset.target;
  const topOffset = 96;
  for (const l of links) {
    const el = document.getElementById(l.dataset.target);
    if (el && el.getBoundingClientRect().top <= topOffset) active = l.dataset.target;
  }
  links.forEach(l => l.classList.toggle("active", l.dataset.target === active));
}

window.addEventListener("scroll", updateTocSpy, { passive: true });
window.addEventListener("hashchange", () => {
  const id = location.hash.slice(1);
  if (PAGES[id] && id !== currentPageId) navigate(id, false);
});

function copyCode(btn, enc) {
  const text = decodeURIComponent(enc);
  navigator.clipboard?.writeText(text).catch(() => {});
  btn.innerHTML = `${svgIcon('check')}<span>Скопировано</span>`;
  btn.classList.add("copied");
  setTimeout(() => {
    btn.innerHTML = `${svgIcon('copy')}<span>Копировать</span>`;
    btn.classList.remove("copied");
  }, 1600);
}

function switchTab(btn, paneId) {
  const wrap = btn.closest(".tabs");
  wrap.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
  wrap.querySelectorAll(".tab-pane").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById(paneId).classList.add("active");
}

function updateCliBuilder() {
  const mode = document.getElementById("cbMode")?.value;
  if (!mode) return;
  const mem = document.getElementById("cbMem").value;
  const target = document.getElementById("cbTarget").value;
  const fast = document.getElementById("cbFast").checked;
  const dbg = document.getElementById("cbDbg").checked;
  const verbose = document.getElementById("cbVerbose").checked;
  const json = document.getElementById("cbJson").checked;

  let cmd = "alc";
  if (fast) cmd += " --fast";
  if (dbg) cmd += " -g";
  if (verbose) cmd += " -v";
  if (json) cmd += " --diag json";

  if (mode === "file") cmd += " Main.alc build/app";
  else if (mode === "check") cmd += " Main.alc --check";
  else if (mode === "proj") cmd += " --build";
  else if (mode === "lib") cmd += " --lib build/mylib.all src/MyLib.alc";
  else if (mode === "check-std") cmd += " --check-std";
  else if (mode === "test") cmd += " --test tests";
  else if (mode === "ir2") cmd += " --ir2 Main.alc";
  else if (mode === "fmt") cmd += " --fmt -w Main.alc";

  if (mode === "file" || mode === "check" || mode === "proj" || mode === "lib" || mode === "check-std") {
    if (mem !== "gc" || mode === "lib" || mode === "check-std") cmd += " --mem " + mem;
  }
  if ((mode === "file" || mode === "check" || mode === "proj") && target !== "host") {
    cmd += " --target " + target;
  }
  document.getElementById("cbOut").innerHTML = codeBlock(cmd, "bash", "Команда");
}

// === 6. Theme & Search ===
const themeBtn = document.getElementById("themeBtn");
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("al-docs-theme", t);
  themeBtn.innerHTML = svgIcon(t === "dark" ? "sun" : "moon");
}
themeBtn.onclick = () => {
  const cur = document.documentElement.getAttribute("data-theme");
  applyTheme(cur === "dark" ? "light" : "dark");
};
const savedTheme = localStorage.getItem("al-docs-theme");
applyTheme(savedTheme === "light" || savedTheme === "dark" ? savedTheme : "dark");

document.getElementById("mobileMenuBtn").innerHTML = svgIcon("menu");
document.getElementById("brandMark").innerHTML = svgIcon("mark");
document.getElementById("searchIconWrap").innerHTML = svgIcon("search");
document.getElementById("modalSearchIcon").innerHTML = svgIcon("search");
document.getElementById("mobileMenuBtn").onclick = () => {
  document.getElementById("sidebar").classList.toggle("open");
};

const searchModal = document.getElementById("searchModal");
const searchInput = document.getElementById("searchInput");
const searchResults = document.getElementById("searchResults");
let searchIndex = [], searchMatches = [], searchSel = 0;

function buildSearchIndex() {
  searchIndex = flatOrder.map(item => {
    const p = PAGES[item.id];
    const plain = p.html().replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    return { id: item.id, title: item.title, group: p.group, text: (item.title + " " + p.lead + " " + plain).toLowerCase(), snippet: p.lead };
  });
}

function openSearch() {
  searchModal.classList.add("open");
  searchInput.value = "";
  renderSearch("");
  setTimeout(() => searchInput.focus(), 20);
}
function closeSearch() { searchModal.classList.remove("open"); }

function renderSearch(q) {
  const ql = q.trim().toLowerCase();
  searchMatches = ql
    ? searchIndex.filter(it => it.text.includes(ql)).slice(0, 12)
    : searchIndex.slice(0, 8);
  searchSel = 0;
  if (!searchMatches.length) {
    searchResults.innerHTML = `<div class="search-empty">Ничего не найдено по запросу «${escHtml(q)}»</div>`;
    return;
  }
  drawSearchList();
}

function drawSearchList() {
  searchResults.innerHTML = searchMatches.map((m, i) => `
    <div class="search-item ${i === searchSel ? 'selected' : ''}" onclick="closeSearch(); navigate('${m.id}')">
      <div class="search-item-title">${escHtml(m.title)}</div>
      <div class="search-item-meta">${escHtml(m.group)} · ${escHtml(m.snippet.slice(0, 88))}</div>
    </div>
  `).join("");
}

document.getElementById("openSearchBtn").onclick = openSearch;
searchModal.onclick = closeSearch;
searchInput.addEventListener("input", e => renderSearch(e.target.value));
window.addEventListener("keydown", e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    searchModal.classList.contains("open") ? closeSearch() : openSearch();
  } else if (e.key === "/" && !searchModal.classList.contains("open") && document.activeElement.tagName !== "INPUT") {
    e.preventDefault();
    openSearch();
  } else if (searchModal.classList.contains("open")) {
    if (e.key === "Escape") closeSearch();
    else if (e.key === "ArrowDown" && searchMatches.length) { e.preventDefault(); searchSel = (searchSel + 1) % searchMatches.length; drawSearchList(); }
    else if (e.key === "ArrowUp" && searchMatches.length) { e.preventDefault(); searchSel = (searchSel - 1 + searchMatches.length) % searchMatches.length; drawSearchList(); }
    else if (e.key === "Enter" && searchMatches[searchSel]) { closeSearch(); navigate(searchMatches[searchSel].id); }
  }
});

buildSearchIndex();
const initHash = location.hash.slice(1);
navigate(PAGES[initHash] ? initHash : "overview", false);