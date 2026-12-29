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

// === 2. AL Syntax Highlighter (mirrors AlSyntax.alc) ===
const AL_KEYWORDS = new Set("Use,Embed,Class,Struct,Interface,Enum,Set,As,If,Else,While,For,In,Range,Return,Break,Continue,Try,Catch,Finally,Throw,Match,When,Default,By,Implements,Of,Public,Private,Protected,Static,Abstract,Override,Maybe,NotMaybe,Link,Lambda,Otherwise,IsA,And,Or,Not,Is,IsNot,To,Reference".split(","));
const AL_TYPES = new Set("Integer,Long,Float,Double,Boolean,String,List,Map,Func,Void,Error,Terminal,System,File,Directory,Path,Text,Math,MathI,MathL,MathF,MathD,Bits,Unsafe,Memory,Graphics,GraphicsEvent,Audio,AudioMixer,Font,TtfFont,Svg,Theme,Process,ProcessJob,Clipboard,Assets,StringBuilder,Random,Vector2F,Vector2I,Vector3F,Vector3I,Vector4F,Vector4I,Vec2F,Vec3F,Vec4F,Mat4F,Float32Array,Int32Array,ByteBuffer,StructArray,Socket,PngDecoder,JpegDecoder,Image,OggDecoder,Gpu,GpuShaders,Spirv,SpirvCompiler,Thread,Mutex,CondVar,AtomicLong,Simd,Stack,Queue,PriorityQueue,HashSet,Pair,Algorithm,GpuBuffer,GpuBufferI32,GpuBufferF32,Vec2,Vec3,Vec4,Mat3,Mat4,Texture2D".split(","));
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
    if (t.startsWith("func ") || t === "endfunc" || t.startsWith("label ")) return `<span class="tok-cls">${escHtml(line)}</span>`;
    if (t.startsWith("string ") || t.startsWith("entry ") || t.startsWith("memmode ")) return `<span class="tok-kw">${escHtml(line)}</span>`;
    if (t.includes("rt_own_free") || t.startsWith("call dr")) return `<span class="tok-str">${escHtml(line)}</span>`;
    if (t.startsWith("call") || t.startsWith("jmp") || t.startsWith("jz") || t.startsWith("jnz") || t === "ret") return `<span class="tok-type">${escHtml(line)}</span>`;
    return escHtml(line);
  }).join("\n");
}

function codeBlock(code, lang = "al", title = "AL") {
  let body = escHtml(code.trim());
  if (lang === "al") body = highlightAL(code.trim());
  else if (lang === "ir") body = highlightIR(code.trim());
  const rawEnc = encodeURIComponent(code.trim());
  return `<div class="code-block">
    <div class="code-header">
      <span>${escHtml(title)}</span>
      <button class="copy-btn" onclick="copyCode(this, '${rawEnc}')">${svgIcon('copy')}<span>Копировать</span></button>
    </div>
    <div class="code-inner"><pre><code>${body}</code></pre></div>
  </div>`;
}

// === 3. Pipeline Inspector Data (Overview Moment) ===
const PIPELINE_CASES = {
  hello: {
    file: "Hello.alc",
    target: "ELF x64 · PE+ x64 · Mach-O arm64",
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
    ir: `entry main
memmode gc
func F_Hello_Main_S_0 1 3
  const 0
  stloc 1
  const 1
  stloc 2
  label L1
  ldloc 2
  const 11
  lt
  jz L2
  ldloc 1
  ldloc 2
  add32
  stloc 1
  jmp L1
  label L2
  ldloc 1
  callrt rt_str_from_i64 1
  callrt rt_out_line 1
  const 0
  ret
endfunc`
  },
  own: {
    file: "OwnDemo.alc",
    target: "--mem own · детерминированный drop",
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
    ir: `memmode own
func F_OwnDemo_Main_S_0 1 4
  callrt rt_list_new 0
  dup
  const 5
  callrt rt_list_add 2
  drop
  stloc 1
  ldloc 1
  call F_OwnDemo_Borrow_I_L 1
  drop
  ldloc 1
  call cl0 1
  stloc 2
  ldloc 2
  ld64
  callrt rt_str_from_i64 1
  callrt rt_out_line 1
  ldloc 2
  call dr0 1
  ldloc 1
  call dr0 1
  const 0
  ret
endfunc`
  },
  spirv: {
    file: "ScaleKernel.alc",
    target: "alc --spirv · SPIR-V 1.3 binary",
    al: `Use Math

Class ScaleKernel {
	Kernel (
		id As Integer,
		scale As Float,
		inp As Link As GpuBuffer,
		out As Link As GpuBuffer
	) {
		out[id] = Math.Sqrt(inp[id]) * scale
	}
}`,
    ir: `; SPIR-V header: 0x07230203, v1.3
OpCapability Shader
OpMemoryModel Logical GLSL450
OpExtInstImport "GLSL.std.450"
OpEntryPoint GLCompute %main "main" %gl_GlobalInvocationID
OpExecutionMode %main LocalSize 64 1 1
OpDecorate %pc Block
%val  = OpLoad %f32 %ptr_inp
%sq   = OpExtInst %f32 %glsl Sqrt %val
%res  = OpFMul %f32 %sq %scale
        OpStore %ptr_out %res`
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
      { id: "std-concurrency", title: "Потоки, Mutex и ProcessJob" },
      { id: "std-network", title: "Сокеты и декодеры форматов" }
    ]
  },
  {
    group: "Графика, GPU и звук",
    items: [
      { id: "graphics-ui", title: "Graphics, шрифты и SVG" },
      { id: "gpu-spirv", title: "GPU Compute и SPIR-V" },
      { id: "audio", title: "Audio и AudioMixer" }
    ]
  },
  {
    group: "Инструменты и компилятор",
    items: [
      { id: "cli-reference", title: "Справочник CLI (alc)" },
      { id: "ide-lsp", title: "ALIDE и LSP-сервер" },
      { id: "compiler-arch", title: "Архитектура компилятора" }
    ]
  }
];

const PAGES = {
  overview: {
    group: "Введение",
    title: "Язык программирования AL",
    lead: "AL компилируется в нативный машинный код без внешнего C-компилятора и линкера. Один инструмент alc собирает бинарники под Linux, Windows и macOS, проверяет владение памятью, компилирует SPIR-V шейдеры и запускает встроенную IDE.",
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
            <button class="pipe-btn" onclick="switchPipeline('spirv', this)">--spirv</button>
          </div>
          <div class="pipe-meta" id="pipeMeta"></div>
        </div>
        <div class="pipeline-split" id="pipeSplit"></div>
      </div>

      <h2 class="no-rule">Устройство языка и тулчейна</h2>
      <div class="index-grid">
        <div class="index-block">
          <h3>${svgIcon('layers')} Три модели памяти</h3>
          <p>Переключайте консервативный <code>gc</code>, статический borrow-checker <code>own</code> и линейную <code>arena</code> флагом <code>--mem</code>.</p>
          <button class="index-link" onclick="navigate('memory-modes')">Модель памяти ${svgIcon('arrowRight')}</button>
        </div>
        <div class="index-block">
          <h3>${svgIcon('cpu')} Собственные бэкенды</h3>
          <p>Прямая генерация ELF, PE/PE+ (с PDB) и Mach-O (arm64) для x64, x86, ARM64, ARM и RISC-V 64 с кешем <code>.alcache</code>.</p>
          <button class="index-link" onclick="navigate('compiler-arch')">Архитектура alc ${svgIcon('arrowRight')}</button>
        </div>
        <div class="index-block">
          <h3>${svgIcon('code')} Встроенный GPU и SPIR-V</h3>
          <p>Компиляция AL-функций в SPIR-V 1.3 и исполнение вычислительных и графических пайплайнов на Vulkan, DX12 и Metal.</p>
          <button class="index-link" onclick="navigate('gpu-spirv')">GPU Compute ${svgIcon('arrowRight')}</button>
        </div>
        <div class="index-block">
          <h3>${svgIcon('terminal')} ALIDE и LSP в одном бинаре</h3>
          <p>Редактор с живым IR X-Ray (<code>--ide</code>), форматтер (<code>--fmt</code>) и сервер JSON-RPC (<code>--lsp</code>).</p>
          <button class="index-link" onclick="navigate('ide-lsp')">Среда разработки ${svgIcon('arrowRight')}</button>
        </div>
      </div>

      <h2>Основные правила синтаксиса</h2>
      <ul>
        <li><strong>Один файл — один модуль:</strong> имя файла без расширения совпадает с именем объявленного <code class="inline">Class</code>, <code class="inline">Struct</code>, <code class="inline">Interface</code> или <code class="inline">Enum</code>.</li>
        <li><strong>Семантика значений по умолчанию:</strong> классы и коллекции копируются при присваивании и передаче, если не указан модификатор <code class="inline">Reference</code> или ссылка <code class="inline">Link As T</code>.</li>
        <li><strong>Null-безопасность:</strong> возможный <code class="inline">Null</code> выражается типом <code class="inline">Maybe T</code> и проверяется до использования.</li>
      </ul>
    `
  },

  quickstart: {
    group: "Введение",
    title: "Быстрый старт",
    lead: "Создайте стартовый проект, проверьте типы и соберите исполняемый файл одной утилитой alc.",
    html: () => `
      <h2>Стартовый проект</h2>
      <p>Команда <code class="inline">--init</code> создаёт конфигурацию <code class="inline">.alp</code> и файл с точкой входа <code class="inline">Main ()</code>:</p>
      ${codeBlock(`alc --init myapp
cd myapp
alc --build --run`, "bash", "Terminal")}

      <h2>Компиляция отдельного файла</h2>
      <p>Для одного файла проектный манифест не нужен — <code class="inline">alc</code> разрешает зависимости по директивам <code class="inline">Use</code>:</p>
      ${codeBlock(`# Проверка синтаксиса и типов без сборки #
alc Hello.alc --check

# Сборка нативного исполняемого файла #
alc Hello.alc ./hello
./hello

# Сборка с отключением проверок переполнения (-O2) #
alc Hello.alc ./hello --fast`, "bash", "Terminal")}

      <div class="callout">
        <div class="callout-title">Диагностика компилятора</div>
        <p>При ошибке <code>alc</code> выводит фрагмент строки, маркер позиции и подсказку (<code>--diag json</code> для IDE и CI):</p>
      </div>
      <div class="diag-box">
<span class="diag-err">error:</span> use of moved value 'a' (use 'Link' to borrow or '.Clone()' to copy)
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
              <option value="proj">Сборка проекта (.alp)</option>
              <option value="lib">Библиотека (.all)</option>
              <option value="shared">Разделяемая (.als)</option>
              <option value="spirv">SPIR-V шейдер</option>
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
              <option value="linux-x86">linux-x86</option>
              <option value="linux-arm">linux-arm</option>
              <option value="linux-riscv64">linux-riscv64</option>
              <option value="windows-x64">windows-x64</option>
              <option value="windows-x86">windows-x86</option>
              <option value="windows-arm64">windows-arm64</option>
              <option value="macos-arm64">macos-arm64</option>
            </select>
          </div>
        </div>
        <div class="cli-checks">
          <label><input type="checkbox" id="cbFast" onchange="updateCliBuilder()"> --fast (-O2)</label>
          <label><input type="checkbox" id="cbDbg" onchange="updateCliBuilder()"> -g (DWARF / PDB)</label>
          <label><input type="checkbox" id="cbNoCache" onchange="updateCliBuilder()"> --no-cache</label>
          <label><input type="checkbox" id="cbVerbose" onchange="updateCliBuilder()"> -v</label>
        </div>
        <div id="cbOut"></div>
      </div>
    `
  },

  projects: {
    group: "Введение",
    title: "Проекты и пакеты (.alp / .all / .als)",
    lead: "Манифест .alp описывает сборку бинарников, архивов исходников .all и нативных динамических библиотек .als с автоматической генерацией C-заголовков.",
    html: () => `
      <h2>Конфигурация .alp</h2>
      ${codeBlock(`# Alternative Language Project #
name=MyApp
version=1.0
type=binary
entry=src/Main.alc
output=bin/myapp
mem=gc
target=host
fast=false
cache=true
debug=false
embed=assets=assets/
icon=assets/app.ico`, "ini", "myapp.alp")}

      <div class="table-wrap">
        <table>
          <thead><tr><th>Ключ</th><th>Значения</th><th>Назначение</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">type</code></td><td><code class="inline">binary</code>, <code class="inline">library</code>, <code class="inline">shared</code></td><td>Тип выходного артефакта</td></tr>
            <tr><td><code class="inline">entry</code></td><td>Путь к <code class="inline">.alc</code></td><td>Точка входа для <code class="inline">type=binary</code></td></tr>
            <tr><td><code class="inline">file</code></td><td>Путь к <code class="inline">.alc</code></td><td>Список модулей для <code class="inline">library</code> и <code class="inline">shared</code></td></tr>
            <tr><td><code class="inline">output</code> / <code class="inline">out</code></td><td>Путь</td><td>Путь результата (по умолчанию <code class="inline">build/&lt;name&gt;</code>)</td></tr>
            <tr><td><code class="inline">mem</code></td><td><code class="inline">gc</code>, <code class="inline">own</code>, <code class="inline">arena</code></td><td>Модель управления памятью</td></tr>
            <tr><td><code class="inline">target</code></td><td><code class="inline">host</code> или <code class="inline">os-arch</code></td><td>Целевая операционная система и архитектура</td></tr>
            <tr><td><code class="inline">header</code></td><td>Путь к <code class="inline">.h</code></td><td>C-заголовок для <code class="inline">type=shared</code></td></tr>
            <tr><td><code class="inline">embed</code></td><td><code class="inline">path</code> или <code class="inline">key=path</code></td><td>Упаковка файла или каталога в секцию <code class="inline">g_assets</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>Библиотеки .all и нативные .als</h2>
      <p>Архив <code class="inline">.all</code> (формат <code class="inline">ALL1</code>) упаковывает модули AL в текстовый пакет, сохраняя дженерики и строгую типизацию. Разделяемая библиотека <code class="inline">.als</code> собирается в нативный ELF <code class="inline">.so</code> или PE <code class="inline">.dll</code> и экспортирует статические методы с C-совместимыми типами.</p>
      ${codeBlock(`# Упаковка библиотеки .all #
alc --lib build/geometry.all geometry/Geometry.alc geometry/Shapes/Circle.alc --name Geometry --version 1.0
alc --lib-info build/geometry.all

# Сборка .als и заголовочного файла .h #
alc --shared build/mathlib.als MathLib.alc --header build/mathlib.h`, "bash", "Terminal")}

      <h2>Встраивание ресурсов (Embed и Assets)</h2>
      ${codeBlock(`Use Terminal
Use Assets

Embed "data/config.json" As "config.json"

Class App {
	Main () {
		If (Assets.Exists("config.json")) {
			Terminal.OutLine(Assets.ReadText("config.json"))
		}
	}
}`, "al", "App.alc")}
    `
  },

  syntax: {
    group: "Основы языка",
    title: "Синтаксис, типы и операторы",
    lead: "Статическая типизация с явным объявлением переменных через Set, приведением через As и автоматической инициализацией по умолчанию.",
    html: () => `
      <h2>Импорты и комментарии</h2>
      <ul>
        <li><code class="inline">Use Name</code> или <code class="inline">Use folder/Name</code> подключает класс или перечисление. При совпадении коротких имён задавайте псевдоним: <code class="inline">Use folder/Name As MyAlias</code>.</li>
        <li>Комментарии заключаются в символы <code class="inline">#</code>: <code class="inline"># комментарий #</code>.</li>
      </ul>

      <h2>Система типов</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Тип</th><th>Представление</th><th>Литералы и значение по умолчанию</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">Integer</code></td><td>32-bit signed</td><td><code class="inline">42</code>, <code class="inline">0xFF</code>, <code class="inline">0b1010</code> (по умолч. <code class="inline">0</code>)</td></tr>
            <tr><td><code class="inline">Long</code></td><td>64-bit signed</td><td><code class="inline">42L</code>, <code class="inline">0x1000L</code> (по умолч. <code class="inline">0L</code>)</td></tr>
            <tr><td><code class="inline">Float</code></td><td>32-bit IEEE-754</td><td><code class="inline">3.14F</code>, <code class="inline">1F</code> (по умолч. <code class="inline">0.0F</code>)</td></tr>
            <tr><td><code class="inline">Double</code></td><td>64-bit IEEE-754</td><td><code class="inline">3.14</code>, <code class="inline">1e-5</code>, <code class="inline">2D</code> (по умолч. <code class="inline">0.0</code>)</td></tr>
            <tr><td><code class="inline">Boolean</code></td><td>Логический</td><td><code class="inline">True</code>, <code class="inline">False</code> (по умолч. <code class="inline">False</code>)</td></tr>
            <tr><td><code class="inline">String</code></td><td>UTF-16 строка</td><td><code class="inline">"text"</code>, <code class="inline">"""multi"""</code> (по умолч. <code class="inline">""</code>)</td></tr>
            <tr><td><code class="inline">List As T</code></td><td>Динамический массив</td><td><code class="inline">[1, 2, 3]</code>, пустой <code class="inline">[]</code> с известным типом</td></tr>
            <tr><td><code class="inline">Map As K And V</code></td><td>Хеш-таблица</td><td><code class="inline">["a": 1]</code> (ключи: <code class="inline">String</code>, <code class="inline">Integer</code>, <code class="inline">Long</code>, <code class="inline">Boolean</code>, <code class="inline">Enum</code>)</td></tr>
            <tr><td><code class="inline">Func ...</code></td><td>Функция / замыкание</td><td><code class="inline">Func As Integer To Boolean</code>, <code class="inline">Func</code></td></tr>
          </tbody>
        </table>
      </div>

      <h2>Переменные, приведения и операторы</h2>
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
        <div class="callout-title">Проверки переполнения</div>
        <p>По умолчанию целочисленное переполнение (<code>add</code>, <code>sub</code>, <code>mul</code>, <code>neg</code>) и деление на ноль генерируют исключение <code>Error</code>, которое перехватывается через <code>Try/Catch</code>. Флаг <code>--fast</code> отключает проверки переполнения.</p>
      </div>
    `
  },

  "control-flow": {
    group: "Основы языка",
    title: "Управление потоком и ошибки",
    lead: "Условия If, циклы While и For/Range, сопоставление с образцом Match (включая проверку подтипов When As) и исключения Try/Catch/Finally.",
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
      <p><code class="inline">Match</code> поддерживает блочную форму (<code class="inline">When ... { ... }</code>), двоеточие (<code class="inline">When ...:</code> / <code class="inline">Default:</code>) и проверку типа через <code class="inline">When As Type var</code>:</p>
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
      <p>Пользовательские ошибки наследуются от <code class="inline">Error</code> (поле <code class="inline">Message As String</code>). Блок <code class="inline">Finally</code> выполняется при любом выходе из <code class="inline">Try</code>, включая <code class="inline">Return</code>, <code class="inline">Break</code> и <code class="inline">Continue</code>.</p>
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
    lead: "Обычные классы ведут себя как значения, Struct размещаются без заголовка объекта, а Link As T передаёт ссылку.",
    html: () => `
      <h2>Классы и модификаторы</h2>
      <p>Для методов и полей доступны <code class="inline">Public</code>, <code class="inline">Private</code>, <code class="inline">Protected</code>, <code class="inline">Static</code>, <code class="inline">Override</code> и <code class="inline">Abstract</code>. Класс с модификатором <code class="inline">As Reference</code> не копируется при присваивании.</p>
      ${codeBlock(`Class Counter {
	Set Value As Public Integer = 0
	Inc () {
		Value += 1
		Return This
	} As Link As Counter
}

Class Animal {
	Set Name As Public String = "animal"
	Speak () As Abstract String
} As Abstract

Class Dog By Animal Implements Named {
	Speak () { Return "Woof" } As Override String
	Name () { Return This.Name } As String
}`, "al", "OopDemo.alc")}

      <h2>Unboxed Struct и перегрузка операторов</h2>
      <p><code class="inline">Struct</code> хранит поля линейно без vtable (допускаются только не-Maybe примитивы и вложенные <code class="inline">Struct</code>):</p>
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

      <p>Поддерживаемые имена перегрузки: <code class="inline">OpAdd</code>, <code class="inline">OpSub</code>, <code class="inline">OpMul</code>, <code class="inline">OpDiv</code>, <code class="inline">OpMod</code>, <code class="inline">OpEq</code>, <code class="inline">OpNe</code>, <code class="inline">OpLt</code>, <code class="inline">OpLe</code>, <code class="inline">OpGt</code>, <code class="inline">OpGe</code>, <code class="inline">OpBitAnd</code>, <code class="inline">OpBitOr</code>, <code class="inline">OpBitXor</code>, <code class="inline">OpShl</code>, <code class="inline">OpShr</code>, <code class="inline">OpNeg</code>, <code class="inline">OpBitNot</code>.</p>

      <h2>Перечисления (Enum)</h2>
      ${codeBlock(`Enum Color { Red, Green = 5, Blue }

Set c As Color = Color.Green
Set s As String = c.Name()          # "Green" #
Set n As Integer = c.Ordinal()      # 5 #
Set parsed As Color = Color.Parse("Blue")
For (item As Color In Color.Values()) { ... }`, "al", "ColorDemo.alc")}
    `
  },

  "generics-lambdas": {
    group: "Основы языка",
    title: "Дженерики, Lambda и Maybe",
    lead: "Обобщённые классы и методы мономорфизируются при компиляции, лямбды захватывают переменные по ссылке, а Maybe защищает от Null.",
    html: () => `
      <h2>Дженерики (Of T)</h2>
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
      ${codeBlock(`Set limit As Integer = 10
Set pred As Func As Integer To Boolean = Lambda (x As Integer) { Return x > limit } As Boolean
limit = 20

Set filtered As List As Integer = Algorithm.Filter(numbers, pred)`, "al", "Lambdas.alc")}

      <h2>Maybe и сужение типов</h2>
      <ul>
        <li><code class="inline">x Otherwise fallback</code> — значение или запасной вариант при <code class="inline">Null</code>.</li>
        <li><code class="inline">x As NotMaybe</code> — разворачивание с ошибкой времени выполнения при <code class="inline">Null</code>.</li>
        <li><code class="inline">If (x IsNot Null)</code> и <code class="inline">If (x Is Null) Return</code> автоматически сужают <code class="inline">Maybe T</code> до <code class="inline">T</code>.</li>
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
    lead: "Стратегия управления памятью выбирается флагом --mem без переписывания прикладного кода.",
    html: () => `
      <div class="tabs">
        <div class="tab-bar">
          <button class="tab-btn active" onclick="switchTab(this, 'mem-gc')">gc (по умолчанию)</button>
          <button class="tab-btn" onclick="switchTab(this, 'mem-own')">own (владение)</button>
          <button class="tab-btn" onclick="switchTab(this, 'mem-arena')">arena (арена)</button>
        </div>
        <div class="tab-pane active" id="mem-gc">
          <p><strong>Консервативный Mark-Sweep сборщик мусора</strong> (<code class="inline">AlMemory.GcAlloc</code> / <code class="inline">GcCollect</code>). Поддерживает многопоточный Stop-The-World через safepoints в циклах и <code class="inline">GcSafeEnter</code>/<code class="inline">GcSafeExit</code> вокруг блокирующих системных вызовов. Строки и примитивные массивы помечаются флагом <code class="inline">noscan</code>.</p>
          ${codeBlock(`Use Memory
Memory.Collect()
Terminal.OutLine("Live: " + Memory.LiveObjects() As String + ", Used: " + Memory.UsedBytes() As String)`, "al", "GcStats.alc")}
        </div>
        <div class="tab-pane" id="mem-own">
          <p><strong>Статическая проверка владения и заимствований:</strong> присваивание или передача по значению перемещает объект (<em>move</em>). Повторное чтение перемещённой переменной запрещается компилятором. Для заимствования используется <code class="inline">Link As T</code>, для копирования — <code class="inline">.Clone()</code>. При выходе из области видимости компилятор генерирует вызов drop-функции (<code class="inline">rt_own_free</code>).</p>
          ${codeBlock(`Set a As List As Integer = [1, 2]
Set ref As Link As List As Integer = a   # заимствование (borrow) #
ref.Add(3)
Set copy As List As Integer = a.Clone()  # явная копия #
Set moved As List As Integer = a         # move: переменная 'a' перемещена #`, "al", "OwnMode.alc")}
        </div>
        <div class="tab-pane" id="mem-arena">
          <p><strong>Линейный bump-аллокатор</strong> (<code class="inline">rt_raw_alloc</code>): выделение памяти за O(1) страницами по 8 МБ (<code class="inline">mmap</code> / <code class="inline">VirtualAlloc</code>) без сборщика мусора и деструкторов. Подходит для CLI-инструментов и однопроходных утилит.</p>
        </div>
      </div>

      <h2>Ошибки владения при --mem own</h2>
      <ul>
        <li><code class="inline">use of moved value 'a'</code> — переменная уже перемещена; используйте <code class="inline">Link</code> или <code class="inline">.Clone()</code>.</li>
        <li><code class="inline">cannot move 'a' while it is borrowed by a Link</code> — время жизни активной ссылки ещё не закончилось.</li>
        <li><code class="inline">cannot return a Link to local variable</code> — запрещён возврат ссылки на локальный объект.</li>
      </ul>
    `
  },

  "unsafe-simd": {
    group: "Память и система",
    title: "Unsafe, Simd и буферы",
    lead: "Прямой доступ к памяти, системные вызовы, FFI, аппаратный SIMD (AVX2 / FMA) и типизированные буферы.",
    html: () => `
      <h2>Класс Unsafe и Memory</h2>
      <p>Вызовы <code class="inline">Unsafe</code> компилируются напрямую в инструкции процессора: <code class="inline">Load8/16/32/32S/64</code>, <code class="inline">Store8/16/32/64</code>, <code class="inline">Syscall</code>, <code class="inline">AtomicCas64</code>, <code class="inline">CpuPause</code>, <code class="inline">MemFence</code>, <code class="inline">CCall</code>/<code class="inline">WinCall</code>, <code class="inline">DoubleBits</code>/<code class="inline">AsDouble</code>.</p>
      <p>Для ручного выделения памяти поверх <code class="inline">AlHeap</code> (размеры 16B–64KB) используйте <code class="inline">Memory.HeapAlloc</code>, <code class="inline">Memory.HeapRealloc</code>, <code class="inline">Memory.HeapFree</code>, а также классы <code class="inline">ByteBuffer</code>, <code class="inline">StructArray</code>, <code class="inline">Float32Array</code> и <code class="inline">Int32Array</code>.</p>

      <h2>Векторизация Simd (AVX2 / FMA)</h2>
      <p>На <code class="inline">x64</code> модуль <code class="inline">Simd</code> проверяет CPUID/OSXSAVE (<code class="inline">Simd.HasAvx2()</code>, <code class="inline">Simd.HasFma()</code>) и использует 256-битные регистры YMM с автоматическим скалярным fallback на других архитектурах:</p>
      ${codeBlock(`Use Simd
Use Float32Array

Set a As Float32Array
Set b As Float32Array
Set out As Float32Array
a.Init(1024)
b.Init(1024)
out.Init(1024)

Simd.FmaF32(a.Ptr(), b.Ptr(), out.Ptr(), out.Ptr(), 1024)
Set dot As Float = Simd.DotF32(a.Ptr(), b.Ptr(), 1024)`, "al", "SimdDemo.alc")}
    `
  },

  "std-core": {
    group: "Стандартная библиотека",
    title: "Коллекции, текст, файлы, Math",
    lead: "Встроенные модули из compiler/native и compiler/lib поставляются внутри компилятора без внешних библиотек.",
    html: () => `
      <h2>Коллекции и Algorithm</h2>
      <ul>
        <li><code class="inline">List As T</code>: <code class="inline">Add</code>, <code class="inline">Get</code>, <code class="inline">Put</code>, <code class="inline">Insert</code>, <code class="inline">RemoveAt</code>, <code class="inline">Contains</code>, <code class="inline">Count</code>, <code class="inline">Clear</code>.</li>
        <li><code class="inline">Map As K And V</code>: <code class="inline">Put</code>, <code class="inline">Get</code>, <code class="inline">Find</code> (возвращает <code class="inline">Maybe V</code>), <code class="inline">Has</code>, <code class="inline">Remove</code>, <code class="inline">Keys</code>, <code class="inline">Count</code>, <code class="inline">Clear</code>.</li>
        <li><code class="inline">Collections/*</code>: <code class="inline">Collections/Stack</code>, <code class="inline">Collections/Queue</code>, <code class="inline">Collections/PriorityQueue</code>, <code class="inline">Collections/HashSet</code>, <code class="inline">Collections/Pair</code>.</li>
        <li><code class="inline">Algorithm</code>: <code class="inline">Sort</code>, <code class="inline">SortBy</code>, <code class="inline">Filter</code>, <code class="inline">Transform</code>, <code class="inline">Fold</code>, <code class="inline">Any</code>, <code class="inline">All</code>, <code class="inline">Count</code>, <code class="inline">ForEach</code>, <code class="inline">Min</code>, <code class="inline">Max</code>, <code class="inline">Sum</code>, <code class="inline">Reverse</code>, <code class="inline">Repeat</code>.</li>
      </ul>

      <h2>Строки и файловая система</h2>
      ${codeBlock(`Use File
Use Directory
Use Path
Use StringBuilder

Set sb As StringBuilder
sb.Append("line 1").AppendLine("").Append("line 2")
File.WriteText(Path.Full("./out.txt"), sb.ToText())
Set lines As List As String = File.ReadLines("./out.txt")`, "al", "IoDemo.alc")}

      <h2>Математика и векторы</h2>
      <p>Модули <code class="inline">Math</code>, <code class="inline">MathI</code>, <code class="inline">MathL</code>, <code class="inline">MathF</code> (<code class="inline">Lerp</code>, <code class="inline">SmoothStep</code>, <code class="inline">SmootherStep</code>, <code class="inline">Wrap</code>, <code class="inline">PingPong</code>), <code class="inline">MathD</code>, <code class="inline">Random</code> и 3D-структуры <code class="inline">Vec2F</code>, <code class="inline">Vec3F</code>, <code class="inline">Vec4F</code>, <code class="inline">Mat4F</code> (<code class="inline">PerspectiveVulkan</code>, <code class="inline">OrthoVulkan</code>, <code class="inline">LookAt</code>).</p>
    `
  },

  "std-concurrency": {
    group: "Стандартная библиотека",
    title: "Потоки, Mutex и ProcessJob",
    lead: "Потоки ОС на x64 и ARM64 (Linux и Windows) с интеграцией в сборщик мусора, атомарными операциями и фоновыми процессами.",
    html: () => `
      <h2>Thread, Mutex и AtomicLong</h2>
      ${codeBlock(`Use Terminal
Use Thread
Use Mutex
Use AtomicLong

Class Concurrent {
	Main () {
		If (Not Thread.IsSupported()) Return
		Set counter As AtomicLong
		Set mu As Mutex
		Set sum As Integer = 0

		Set th As Thread = Thread.SpawnArg(Lambda (id As Long) {
			Set u As Long = counter.Increment()
			mu.Lock()
			sum += 10
			mu.Unlock()
		}, 1L)

		th.Join()
		If (th.HasError()) Terminal.ErrLine(th.ErrorMessage())
		Terminal.OutLine("counter=" + counter.Get() As String)
	}
}`, "al", "Concurrent.alc")}
      <p>Для ожидания событий между потоками используется <code class="inline">CondVar</code> (<code class="inline">Wait(mu, timeoutMs)</code>, <code class="inline">Signal()</code>, <code class="inline">Broadcast()</code>) поверх <code class="inline">futex</code> (Linux) и <code class="inline">WaitOnAddress</code> (Windows).</p>

      <h2>Фоновые процессы (ProcessJob)</h2>
      <p><code class="inline">ProcessJob</code> запускает команду в отдельном потоке с неблокирующим опросом <code class="inline">Poll()</code>, замером времени <code class="inline">RunningMs()</code> и отменой <code class="inline">Cancel()</code>:</p>
      ${codeBlock(`Use ProcessJob

Set job As ProcessJob
Set ok As Boolean = job.Start("alc --version", 1, "ver", 1)
job.Wait()
Terminal.OutLine("exit=" + job.ExitCode As String + " out=" + job.Output)`, "al", "BgJob.alc")}
    `
  },

  "std-network": {
    group: "Стандартная библиотека",
    title: "Сокеты и декодеры форматов",
    lead: "TCP и UDP сокеты через прямые системные вызовы и Winsock2, а также встроенные декодеры PNG, JPEG, BMP, TGA и OGG Vorbis.",
    html: () => `
      <h2>Сетевые сокеты (Socket)</h2>
      ${codeBlock(`Use Socket

Set srv As Socket = Socket.TcpListen("127.0.0.1", 8080)
Set client As Maybe Socket = srv.AcceptClient()
If (client IsNot Null) {
	Set msg As String = client.RecvText(4096)
	Set sent As Integer = client.SendText("HTTP/1.1 200 OK\r\nContent-Length: 2\r\n\r\nOK")
	client.Shutdown()
}
srv.Shutdown()`, "al", "TcpServer.alc")}

      <h2>Декодеры изображений и аудио</h2>
      <ul>
        <li><code class="inline">Image.Load(path)</code> — определяет формат по заголовку (PNG с Inflate и палитрами, Baseline JPEG с IDCT 8×8, BMP, TGA включая RLE) и возвращает RGBA-буфер (<code class="inline">Width</code>, <code class="inline">Height</code>, <code class="inline">Rgba</code>).</li>
        <li><code class="inline">OggDecoder</code> — декодирует OGG Vorbis через <code class="inline">libvorbisfile</code> в список 16-битных PCM-сэмплов.</li>
      </ul>
    `
  },

  "graphics-ui": {
    group: "Графика, GPU и звук",
    title: "Graphics, шрифты и SVG",
    lead: "Оконная и графическая подсистема для X11, Wayland, Win32, Vulkan, DX12 и Metal со сглаженными примитивами, TrueType-шрифтами и SVG-растеризатором.",
    html: () => `
      <h2>Окно и сглаженная 2D-графика</h2>
      <p>Модуль <code class="inline">Graphics</code> поддерживает базовые и сглаженные примитивы (<code class="inline">FillRoundRect</code>, <code class="inline">DrawCircleAA</code>, <code class="inline">LineAA</code>, <code class="inline">Bezier</code>, <code class="inline">GradientV/H</code>, <code class="inline">DrawShadow</code>), а также компоненты <code class="inline">Theme</code> (<code class="inline">DrawCard</code>, <code class="inline">DrawButton</code>, <code class="inline">DrawProgressBar</code>, <code class="inline">DrawBadge</code>).</p>
      ${codeBlock(`Use Graphics
Use Theme

Class Demo {
	Main () {
		Graphics.SetBackend("auto") # auto | vulkan | dx12 | metal | cpu #
		Graphics.SetTargetFps(60)
		Graphics.Open(800, 600, "AL Window")
		While (Not Graphics.ShouldClose()) {
			Graphics.PollEvents()
			If (Graphics.WasKeyPressed(Graphics.KeyEscape)) Break
			Graphics.BeginFrame(Theme.Bg())
			Graphics.DrawCard(24, 24, 320, 180, "Status")
			Graphics.FillRoundRect(48, 84, 272, 48, 8, Theme.Accent(), 255)
			Graphics.EndFrame()
		}
		Graphics.Close()
	}
}`, "al", "WindowDemo.alc")}

      <h2>Шрифты (TtfFont) и векторная графика (Svg)</h2>
      <ul>
        <li><code class="inline">TtfFont</code> — парсер таблиц SFNT (cmap format 4, составные глифы, 8× суперсэмплинг с кешированием глифов).</li>
        <li><code class="inline">Svg</code> — растеризатор SVG-иконок (пути Bezier, дуги, градиенты, <code class="inline">even-odd</code> заливка, кеширование и тонирование).</li>
      </ul>
    `
  },

  "gpu-spirv": {
    group: "Графика, GPU и звук",
    title: "GPU Compute и SPIR-V",
    lead: "SpirvCompiler транслирует вычислительные и графические ядра на AL напрямую в бинарный SPIR-V.",
    html: () => `
      <h2>Вычислительный шейдер на AL</h2>
      <p>Шейдеры поддерживают <code class="inline">GpuBuffer</code> / <code class="inline">GpuBufferI32</code>, uniform-буферы, текстуры (<code class="inline">Sample</code>, <code class="inline">SampleLod</code>), push-константы, <code class="inline">Shared</code>-память группы, <code class="inline">Barrier()</code>, атомарные операции (<code class="inline">AtomicAdd</code>, <code class="inline">AtomicCas</code>) и векторы <code class="inline">Vec2/3/4</code>, <code class="inline">Mat3/4</code>.</p>
      ${codeBlock(`Use Math

Class ScaleDemo {
	Kernel (id As Integer, n As Integer, scale As Float, inp As Link As GpuBuffer, out As Link As GpuBuffer) {
		If (id >= n) Return
		out[id] = Math.Sqrt(inp[id]) * scale
	}
}`, "al", "ScaleKernel.alc")}

      <h2>Диспетчеризация из кода</h2>
      ${codeBlock(`Use Gpu

Gpu.Init()
Set a As Long = Gpu.AllocF32(1024)
Set out As Long = Gpu.AllocF32(1024)
Set spv As List As Integer = Gpu.CompileFile("ScaleDemo.alc", 64)
Set pushBytes As Integer = Gpu.LastPushBytes()
Set kernel As Long = Gpu.LoadKernel("scale", spv, 2, pushBytes)

Set push As Long = Gpu.NewPush(pushBytes)
Gpu.SetPushI32(push, 0, 1024)
Gpu.SetPushF32(push, 1, 2.5F)
Gpu.DispatchPush(kernel, [a, out], push, 16, 1, 1)`, "al", "RunGpu.alc")}

      <p>Для компиляции в файл <code class="inline">.spv</code> используется команда <code class="inline">alc --spirv Kernel.alc kernel.spv --local-size 64</code>.</p>
    `
  },

  audio: {
    group: "Графика, GPU и звук",
    title: "Audio и AudioMixer",
    lead: "Волновой синтез, ADSR-огибающие, чтение/запись WAV и 32-канальный фоновый микшер.",
    html: () => `
      <h2>Синтез и WAV (Audio)</h2>
      <p>Звуковой вывод работает через <code class="inline">libasound.so.2</code> (ALSA) на Linux и <code class="inline">winmm.dll</code> на Windows.</p>
      ${codeBlock(`Use Audio

Audio.Init(44100)
Set ch As List As Integer = Audio.Chord(261.63, 329.63, 392.0, 350, 0.5)
Audio.Envelope(ch, 15, 60, 0.6, 120)
Audio.Play(ch, 1)
Audio.SaveWav("chord.wav", 44100, 1, ch)
Audio.Shutdown()`, "al", "AudioDemo.alc")}

      <h2>Многоканальный микшер (AudioMixer)</h2>
      <p><code class="inline">AudioMixer</code> в отдельном потоке смешивает до 32 голосов с индивидуальной громкостью, панорамой (<code class="inline">-1.0 .. 1.0</code>), питчем (<code class="inline">0.05 .. 8.0</code>) и зацикливанием через <code class="inline">PlayClip</code>, <code class="inline">PlayWav</code> и <code class="inline">PlayPacked</code>.</p>
    `
  },

  "cli-reference": {
    group: "Инструменты и компилятор",
    title: "Справочник CLI (alc)",
    lead: "Команды и флаги компилятора alc.",
    html: () => `
      <h2>Команды</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Команда</th><th>Назначение</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">alc &lt;Main.alc&gt; &lt;out&gt; [opts]</code></td><td>Сборка исполняемого файла</td></tr>
            <tr><td><code class="inline">alc &lt;Main.alc&gt; --check [opts]</code></td><td>Проверка типов без генерации кода</td></tr>
            <tr><td><code class="inline">alc --init [name] [dir]</code></td><td>Создание стартового <code class="inline">.alp</code>-проекта</td></tr>
            <tr><td><code class="inline">alc --build [opts]</code> / <code class="inline">alc &lt;file.alp&gt;</code></td><td>Сборка проекта (<code class="inline">--run</code>, <code class="inline">--check</code>, <code class="inline">--no-cache</code>)</td></tr>
            <tr><td><code class="inline">alc --project-info &lt;file.alp&gt;</code></td><td>Печать конфигурации проекта</td></tr>
            <tr><td><code class="inline">alc --lib &lt;out.all&gt; &lt;files...&gt;</code></td><td>Упаковка архива библиотеки <code class="inline">.all</code></td></tr>
            <tr><td><code class="inline">alc --shared &lt;out.als&gt; &lt;files...&gt;</code></td><td>Сборка разделяемой библиотеки и заголовка <code class="inline">--header</code></td></tr>
            <tr><td><code class="inline">alc --spirv &lt;K.alc&gt; &lt;out.spv&gt;</code></td><td>Компиляция шейдера в SPIR-V (<code class="inline">--local-size XxYxZ</code>)</td></tr>
            <tr><td><code class="inline">alc --fmt [-w] &lt;file.alc&gt;</code></td><td>Форматирование файла (с <code class="inline">-w</code> перезаписывает на месте)</td></tr>
            <tr><td><code class="inline">alc --ide [dir|file] [--gpu]</code></td><td>Запуск графической IDE ALIDE</td></tr>
            <tr><td><code class="inline">alc --lsp [root]</code></td><td>Запуск Language Server (JSON-RPC stdio)</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Флаги</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Флаг</th><th>Описание</th></tr></thead>
          <tbody>
            <tr><td><code class="inline">--target &lt;os-arch&gt;</code></td><td><code class="inline">linux-x64</code>, <code class="inline">linux-x86</code>, <code class="inline">linux-arm64</code>, <code class="inline">linux-arm</code>, <code class="inline">linux-riscv64</code>, <code class="inline">windows-x64</code>, <code class="inline">windows-x86</code>, <code class="inline">windows-arm64</code>, <code class="inline">macos-arm64</code></td></tr>
            <tr><td><code class="inline">--mem &lt;mode&gt;</code></td><td>Модель памяти: <code class="inline">gc</code>, <code class="inline">own</code> или <code class="inline">arena</code></td></tr>
            <tr><td><code class="inline">--fast</code>, <code class="inline">-O2</code></td><td>Отключает проверки переполнения и включает оптимизации</td></tr>
            <tr><td><code class="inline">-g</code>, <code class="inline">--debug</code></td><td>Отладочная информация DWARF (ELF) или CodeView/PDB (PE)</td></tr>
            <tr><td><code class="inline">--ir &lt;file&gt;</code> / <code class="inline">--ir-func &lt;C.M&gt;</code></td><td>Выгрузка IR программы или отдельного метода</td></tr>
            <tr><td><code class="inline">--diag &lt;text|json&gt;</code></td><td>Формат вывода диагностик</td></tr>
            <tr><td><code class="inline">--no-cache</code></td><td>Отключает инкрементальный кеш функций <code class="inline">.alcache</code></td></tr>
            <tr><td><code class="inline">--icon &lt;ico&gt;</code> / <code class="inline">--gui</code></td><td>Иконка и GUI-подсистема Windows (без консоли)</td></tr>
          </tbody>
        </table>
      </div>
    `
  },

  "ide-lsp": {
    group: "Инструменты и компилятор",
    title: "ALIDE и LSP-сервер",
    lead: "В бинарник alc встроены графическая среда разработки ALIDE и Language Server al-lsp.",
    html: () => `
      <h2>Среда разработки ALIDE</h2>
      <p>Запускается командой <code class="inline">alc --ide [dir|file] [--gpu]</code> и работает поверх встроенного рендерера.</p>
      <ul>
        <li><strong>Живой IR X-Ray (<span class="kbd">Ctrl</span> <span class="kbd">Shift</span> <span class="kbd">I</span>):</strong> показывает IR текущего метода, число операций, аллокаций (<code class="inline">rt_alloc</code>), освобождений (<code class="inline">rt_own_free</code>) и виртуальных вызовов (<code class="inline">callv</code>).</li>
        <li><strong>Переключение <code class="inline">gc / own / arena</code>:</strong> смена модели памяти и таргета в верхней панели с подсветкой <code class="inline">Link</code> и <code class="inline">Clone</code> в редакторе.</li>
        <li><strong>Навигация по проекту:</strong> дерево файлов, структура символов (<code class="inline">Sym</code>), визуальный граф зависимостей <code class="inline">Use / By / Implements</code> (<code class="inline">Graph</code>) и визуальный редактор <code class="inline">.alp</code>.</li>
        <li><strong>Предпросмотр ресурсов:</strong> рендеринг <code class="inline">.svg</code> в разных размерах, осциллограмма и воспроизведение <code class="inline">.wav</code>, таблицы <code class="inline">.ttf</code>.</li>
      </ul>

      <h2>Горячие клавиши ALIDE</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Действие</th><th>Сочетание</th></tr></thead>
          <tbody>
            <tr><td>Быстрое открытие файла</td><td><span class="kbd">Ctrl</span> <span class="kbd">P</span></td></tr>
            <tr><td>Сборка / Запуск / Проверка</td><td><span class="kbd">F5</span> / <span class="kbd">F6</span> / <span class="kbd">F7</span></td></tr>
            <tr><td>Переход к определению</td><td><span class="kbd">F12</span></td></tr>
            <tr><td>Поиск и замена</td><td><span class="kbd">Ctrl</span> <span class="kbd">F</span> / <span class="kbd">Ctrl</span> <span class="kbd">H</span></td></tr>
            <tr><td>Форматирование кода</td><td><span class="kbd">Alt</span> <span class="kbd">F</span></td></tr>
            <tr><td>Живой IR X-Ray / Zen Mode</td><td><span class="kbd">Ctrl</span> <span class="kbd">Shift</span> <span class="kbd">I</span> / <span class="kbd">Ctrl</span> <span class="kbd">K</span></td></tr>
          </tbody>
        </table>
      </div>

      <h2>LSP-сервер (<code class="inline">alc --lsp</code>)</h2>
      <p>Поддерживает протокол JSON-RPC 2.0 (<code class="inline">Content-Length</code>): живые диагностики (<code class="inline">publishDiagnostics</code>), автодополнение с выводом типа после точки, <code class="inline">hover</code>, <code class="inline">definition</code>, <code class="inline">documentSymbol</code>, <code class="inline">references</code>, <code class="inline">rename</code> и <code class="inline">formatting</code>.</p>
    `
  },

  "compiler-arch": {
    group: "Инструменты и компилятор",
    title: "Архитектура компилятора",
    lead: "Компилятор alc написан на самом языке AL и напрямую порождает машинный код и исполняемые контейнеры без внешних ассемблеров и линкеров.",
    html: () => `
      <h2>Этапы компиляции</h2>
      <ol>
        <li><strong>Frontend (<code class="inline">Lexer</code>, <code class="inline">Tables</code>, <code class="inline">Expr</code>, <code class="inline">Emit</code>):</strong> разбор модулей, разрешение <code class="inline">.all</code> / <code class="inline">.als</code>, мономорфизация дженериков, анализ перемещений и заимствований для <code class="inline">--mem own</code>, генерация стекового IR и ленивое включение методов портов (<code class="inline">AlLinux</code>, <code class="inline">AlWindows</code>, <code class="inline">AlDarwin</code>).</li>
        <li><strong>Оптимизатор (<code class="inline">IrOpt</code> и <code class="inline">Ssa</code>):</strong> построение CFG, удаление недостижимых блоков, дерево доминаторов (Cooper-Harvey-Kennedy), определение глубины циклов, SSA mem2reg-проталкивание констант/копий, удаление мёртвых локалов и выбор до 5 горячих локальных переменных в регистры.</li>
        <li><strong>Бэкенды и кеш (<code class="inline">Backend</code> + <code class="inline">Arch*</code>):</strong> по-функциональный инкрементальный кеш <code class="inline">.alcache/fn_&lt;target&gt;_&lt;mem&gt;.pack</code> и прямая кодогенерация для <code class="inline">ArchX64</code> (с peephole-оптимизацией и слиянием сравнений с <code class="inline">Jcc</code>), <code class="inline">ArchA64</code> (Linux / Windows / macOS), <code class="inline">ArchX86</code>, <code class="inline">ArchA32</code> и <code class="inline">ArchRv64</code>.</li>
        <li><strong>Линкеры (<code class="inline">Linker</code>, <code class="inline">Pe</code>, <code class="inline">MachO</code>, <code class="inline">Dwarf</code>, <code class="inline">Pdb</code>):</strong> сборка статических и динамических ELF, Windows PE/PE+ (IAT, иконки <code class="inline">.ico</code>, релокации DLL и MSF 7.0 <code class="inline">.pdb</code>) и Apple Silicon Mach-O (с ad-hoc SHA-256 подписью <code class="inline">LC_CODE_SIGNATURE</code>).</li>
      </ol>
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
      <div class="pipe-pane-hdr"><span>${key === 'spirv' ? 'SPIR-V' : 'alc IR'}</span><span>Emit / Backend</span></div>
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
  const nocache = document.getElementById("cbNoCache").checked;
  const verbose = document.getElementById("cbVerbose").checked;

  let cmd = "alc";
  if (fast) cmd += " --fast";
  if (dbg) cmd += " -g";
  if (verbose) cmd += " -v";

  if (mode === "file") cmd += " Main.alc build/app";
  else if (mode === "check") cmd += " Main.alc --check";
  else if (mode === "proj") cmd += " --build";
  else if (mode === "lib") cmd += " --lib build/mylib.all src/MyLib.alc";
  else if (mode === "shared") cmd += " --shared build/mylib.als src/MyLib.alc --header build/mylib.h";
  else if (mode === "spirv") cmd += " --spirv Kernel.alc kernel.spv --local-size 64";

  if (mode !== "lib" && mode !== "spirv") {
    if (mem !== "gc") cmd += " --mem " + mem;
    if (target !== "host" && mode !== "check") cmd += " --target " + target;
    if (nocache && mode !== "check" && mode !== "shared") cmd += " --no-cache";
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