const GRAD = {
  General:    'linear-gradient(135deg,#667eea 0%,#764ba2 100%)',
  Technology: 'linear-gradient(135deg,#141e30 0%,#243b55 100%)',
  Lifestyle:  'linear-gradient(135deg,#f093fb 0%,#f5576c 100%)',
  Travel:     'linear-gradient(135deg,#4facfe 0%,#00f2fe 100%)',
  Food:       'linear-gradient(135deg,#43e97b 0%,#38f9d7 100%)',
  Health:     'linear-gradient(135deg,#a18cd1 0%,#fbc2eb 100%)',
  Finance:    'linear-gradient(135deg,#f6d365 0%,#fda085 100%)',
};
const AVC = {
  General:'#667eea', Technology:'#243b55', Lifestyle:'#f5576c',
  Travel:'#4facfe',  Food:'#43e97b',       Health:'#a18cd1', Finance:'#f6d365',
};

let me   = null;
let cat  = 'General';
let pid  = null;
let searchTimer = null;

// ── API helper ────────────────────────────────────────────────
async function api(file, params = {}, method = 'POST') {
  try {
    let url = 'php/' + file;
    let opts = { method };
    if (method === 'GET') {
      const qs = new URLSearchParams(params).toString();
      if (qs) url += '?' + qs;
    } else {
      opts.body = new URLSearchParams(params);
      opts.headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
    }
    const r = await fetch(url, opts);
    return await r.json();
  } catch (e) {
    return { ok: false, msg: 'Network error. Is XAMPP running?' };
  }
}

// ── Helpers ───────────────────────────────────────────────────
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const isEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const fmt = d => new Date(d).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});

function err(fid, eid, show) {
  document.getElementById(fid).classList.toggle('err-f', !!show);
  document.getElementById(eid).classList.toggle('show', !!show);
}
function toast(msg, type) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'toast ' + type; t.style.display = 'block';
  clearTimeout(t._t); t._t = setTimeout(() => t.style.display='none', 3000);
}
function setLoading(btnId, loading) {
  const b = document.getElementById(btnId);
  if (!b) return;
  b.disabled = loading;
  b._orig = b._orig || b.textContent;
  b.textContent = loading ? 'Please wait…' : b._orig;
}

// ── Nav ───────────────────────────────────────────────────────
function updateNav() {
  document.getElementById('guestNav').style.display = me ? 'none' : 'flex';
  document.getElementById('authBar').style.display  = me ? 'flex'  : 'none';
  if (me) {
    document.getElementById('navAv').textContent   = me.name[0].toUpperCase();
    document.getElementById('navName').textContent = me.name.split(' ')[0];
  }
}

// ── Routing ───────────────────────────────────────────────────
function go(pg, pushState = true) {
  if (pg === 'write'   && !me) { go('login'); toast('Please log in to write a post','no'); return; }
  if (pg === 'profile' && !me) { go('login'); toast('Please log in to view your profile','no'); return; }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('on'));
  document.getElementById('pg-' + pg).classList.add('on');
  window.scrollTo({ top:0, behavior:'smooth' });
  if (pg === 'home')    renderPosts();
  if (pg === 'profile') renderProfile();
  if (pushState) history.pushState({ pg }, '', '#' + pg);
}
window.addEventListener('popstate', e => go((e.state?.pg) || 'home', false));

// ── AUTH ──────────────────────────────────────────────────────
async function doLogin() {
  const email = document.getElementById('lEmail').value.trim();
  const pass  = document.getElementById('lPass').value;
  let ok = true;
  if (!isEmail(email)) { err('lEmail','lEmailE',1); ok=false; } else err('lEmail','lEmailE',0);
  if (!pass)           { err('lPass','lPassE',1);  ok=false; } else err('lPass','lPassE',0);
  if (!ok) return;

  setLoading('loginBtn', true);
  const r = await api('auth.php', { action:'login', email, pass });
  setLoading('loginBtn', false);
  if (!r.ok) { toast(r.msg || 'Login failed','no'); return; }
  me = r.user; updateNav(); go('home');
  toast('Welcome back, ' + me.name.split(' ')[0] + '! 👋','ok');
}

async function doRegister() {
  const name  = document.getElementById('rName').value.trim();
  const email = document.getElementById('rEmail').value.trim();
  const pass  = document.getElementById('rPass').value;
  const conf  = document.getElementById('rConf').value;
  let ok = true;
  if (name.length < 2)  { err('rName','rNameE',1);  ok=false; } else err('rName','rNameE',0);
  if (!isEmail(email))  { err('rEmail','rEmailE',1); ok=false; } else err('rEmail','rEmailE',0);
  if (pass.length < 6)  { err('rPass','rPassE',1);  ok=false; } else err('rPass','rPassE',0);
  if (pass !== conf)    { err('rConf','rConfE',1);  ok=false; } else err('rConf','rConfE',0);
  if (!ok) return;

  setLoading('regBtn', true);
  const r = await api('auth.php', { action:'register', name, email, pass });
  setLoading('regBtn', false);
  if (!r.ok) { toast(r.msg || 'Registration failed','no'); return; }
  me = r.user; updateNav(); go('home');
  toast('Welcome, ' + me.name.split(' ')[0] + '! 🎉','ok');
}

async function doLogout() {
  await api('auth.php', { action:'logout' });
  me = null; updateNav(); go('home');
  toast('Logged out successfully!','ok');
}

// ── POSTS FEED ────────────────────────────────────────────────
function debouncedSearch() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(renderPosts, 300);
}

async function renderPosts() {
  const q = document.getElementById('srch')?.value.trim() || '';
  const r = await api('posts.php', { action:'list', q }, 'GET');
  if (!r.ok) { toast(r.msg || 'Could not load posts','no'); return; }

  const list = r.posts || [];
  document.getElementById('cntBadge').textContent = list.length + ' post' + (list.length !== 1 ? 's' : '');
  const g = document.getElementById('grid');

  if (!list.length) {
    g.innerHTML = `<div class="empty"><div class="ei">📝</div>
      <h3>${q ? 'No results found' : 'No posts yet'}</h3>
      <p>${q ? 'Try different keywords' : 'Be the first to write!'}</p></div>`;
    return;
  }

  g.innerHTML = list.map(p => {
    const c = p.category || 'General';
    return `<div class="card" onclick="openPost(${p.id})">
      <div class="card-img" style="background:${GRAD[c]||GRAD.General}">
        <div class="big-letter">${esc(p.title[0])}</div>
        <span class="cat-tag">${esc(c)}</span>
      </div>
      <div class="card-body">
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.content)}</p>
      </div>
      <div class="card-footer">
        <div class="card-author">
          <div class="mini-av" style="background:${AVC[c]||'#e07b54'}">${esc(p.author[0].toUpperCase())}</div>
          ${esc(p.author)}
        </div>
        <div class="card-like-row">
          <button class="like-btn-card ${p.user_liked>0?'liked':''}"
            onclick="event.stopPropagation();toggleLikeCard(${p.id},this)">
            ${p.user_liked>0?'♥':'♡'} <span class="lc-${p.id}">${p.likes}</span>
          </button>
          <span>${fmt(p.created_at)}</span>
        </div>
      </div>
    </div>`;
  }).join('');
}

// ── OPEN POST ─────────────────────────────────────────────────
async function openPost(id) {
  const r = await api('posts.php', { action:'get', id }, 'GET');
  if (!r.ok) { toast(r.msg || 'Post not found','no'); return; }
  const p = r.post;
  pid = p.id;
  const c = p.category || 'General';

  document.getElementById('dCat').textContent    = c;
  document.getElementById('dTitle').textContent  = p.title;
  document.getElementById('dAuthor').textContent = p.author;
  document.getElementById('dDate').textContent   = fmt(p.created_at);
  document.getElementById('dAv').textContent     = p.author[0].toUpperCase();
  document.getElementById('dAv').style.background = AVC[c] || '#e07b54';
  document.getElementById('dBanner').style.background = GRAD[c] || GRAD.General;
  document.getElementById('dBL').textContent     = p.title[0];
  document.getElementById('dBody').textContent   = p.content;

  updateLikeUI(p);
  renderCmts(p.comments || []);

  // Show delete button only to the post's author
  const delBtn = document.getElementById('detDeleteBtn');
  const isOwner = me && me.id === parseInt(p.author_id);
  delBtn.style.display = isOwner ? 'flex' : 'none';
  go('detail');
}

// ── LIKES ─────────────────────────────────────────────────────
function updateLikeUI(p) {
  const liked = parseInt(p.user_liked) > 0;
  const btn  = document.getElementById('detLikeBtn');
  const icon = document.getElementById('detLikeIcon');
  const cnt  = document.getElementById('detLikeCount');
  btn.classList.toggle('liked', liked);
  icon.textContent = liked ? '♥' : '♡';
  cnt.textContent  = (p.likes || 0) + ' like' + ((p.likes||0)!==1?'s':'');
}

async function toggleLike() {
  if (!me) { toast('Please log in to like posts','no'); return; }
  const r = await api('posts.php', { action:'like', post_id: pid });
  if (!r.ok) { toast(r.msg,'no'); return; }
  document.getElementById('detLikeBtn').classList.toggle('liked', r.liked);
  document.getElementById('detLikeIcon').textContent = r.liked ? '♥' : '♡';
  document.getElementById('detLikeCount').textContent = r.count + ' like' + (r.count!==1?'s':'');
  toast(r.liked ? 'Post liked! ♥' : 'Like removed','ok');
}

async function toggleLikeCard(id, btn) {
  if (!me) { toast('Please log in to like posts','no'); return; }
  const r = await api('posts.php', { action:'like', post_id: id });
  if (!r.ok) { toast(r.msg,'no'); return; }
  btn.classList.toggle('liked', r.liked);
  btn.querySelector('span').textContent = r.count;
  btn.firstChild.textContent = (r.liked ? '♥' : '♡') + ' ';
}

// ── COMMENTS ──────────────────────────────────────────────────
function renderCmts(list) {
  document.getElementById('cmtTitle').textContent = 'Comments (' + list.length + ')';
  const el = document.getElementById('cmtList');
  if (!list.length) {
    el.innerHTML = '<p style="color:#bbb;font-size:.84rem;padding:8px 0">No comments yet. Be the first!</p>';
    return;
  }
  el.innerHTML = list.map(c => {
    const canDel = me && parseInt(c.user_id) === me.id;
    return `<div class="cmt-item" id="cmt-${c.id}">
      <div class="cmt-head">
        <div class="mini-av" style="background:#e07b54;width:24px;height:24px;border-radius:50%;
          display:flex;align-items:center;justify-content:center;font-size:.62rem;
          font-weight:700;color:#fff">${esc(c.author[0].toUpperCase())}</div>
        <strong>${esc(c.author)}</strong>
        <span>${fmt(c.created_at)}</span>
        ${canDel ? `<button class="cmt-del" onclick="deleteCmt(${c.id})">🗑</button>` : ''}
      </div>
      <div class="cmt-txt">${esc(c.content)}</div>
    </div>`;
  }).join('');
}

async function addCmt() {
  if (!me) { toast('Please log in to comment','no'); return; }
  const txt = document.getElementById('cmtInput').value.trim();
  if (!txt) { toast('Comment cannot be empty','no'); return; }
  const r = await api('posts.php', { action:'comment_add', post_id: pid, content: txt });
  if (!r.ok) { toast(r.msg,'no'); return; }
  document.getElementById('cmtInput').value = '';
  // Refresh comments by re-fetching the post
  const pr = await api('posts.php', { action:'get', id: pid }, 'GET');
  if (pr.ok) renderCmts(pr.post.comments);
  toast('Comment added!','ok');
}

async function deleteCmt(cid) {
  if (!confirm('Delete this comment?')) return;
  const r = await api('posts.php', { action:'comment_delete', comment_id: cid });
  if (!r.ok) { toast(r.msg,'no'); return; }
  const el = document.getElementById('cmt-' + cid);
  if (el) el.remove();
  // Update count
  const items = document.querySelectorAll('.cmt-item').length;
  document.getElementById('cmtTitle').textContent = 'Comments (' + items + ')';
  toast('Comment deleted ✓','ok');
}

// ── DELETE POST ───────────────────────────────────────────────
async function deleteCurrentPost() {
  if (!me || !pid) return;
  if (!confirm('Delete this post permanently?')) return;
  const r = await api('posts.php', { action:'delete', id: pid });
  if (!r.ok) { toast(r.msg,'no'); return; }
  toast('Post deleted ✓','ok');
  go('home');
}

async function deletePostById(id) {
  if (!me) return;
  if (!confirm('Delete this post permanently?')) return;
  const r = await api('posts.php', { action:'delete', id });
  if (!r.ok) { toast(r.msg,'no'); return; }
  toast('Post deleted ✓','ok');
  renderProfile();
}

// ── WRITE ─────────────────────────────────────────────────────
function pickCat(el) {
  document.querySelectorAll('.pill').forEach(p => p.classList.remove('sel'));
  el.classList.add('sel');
  cat = el.dataset.v;
}

async function doWrite() {
  const title   = document.getElementById('wTitle').value.trim();
  const content = document.getElementById('wContent').value.trim();
  let ok = true;
  if (title.length < 5)   { err('wTitle','wTitleE',1);     ok=false; } else err('wTitle','wTitleE',0);
  if (content.length < 20){ err('wContent','wContentE',1); ok=false; } else err('wContent','wContentE',0);
  if (!ok) return;

  setLoading('writeBtn', true);
  const r = await api('posts.php', { action:'create', title, content, category: cat });
  setLoading('writeBtn', false);
  if (!r.ok) { toast(r.msg || 'Publish failed','no'); return; }

  document.getElementById('wTitle').value   = '';
  document.getElementById('wContent').value = '';
  go('home');
  toast('Post published! 🚀','ok');
}

// ── PROFILE ───────────────────────────────────────────────────
async function renderProfile() {
  if (!me) return;
  const r = await api('posts.php', { action:'profile' }, 'GET');
  if (!r.ok) { toast(r.msg,'no'); return; }

  const { myPosts, likedPosts } = r;

  document.getElementById('profAv').textContent    = me.name[0].toUpperCase();
  document.getElementById('profName').textContent  = me.name;
  document.getElementById('profEmail').textContent = me.email;
  document.getElementById('profPostCount').textContent  = myPosts.length;
  document.getElementById('profLikeCount').textContent  = likedPosts.length;

  // My posts grid
  const pg = document.getElementById('profPostsGrid');
  pg.innerHTML = !myPosts.length
    ? `<div class="empty-tab"><div class="ei">✍️</div>
        <p>You haven't written any posts yet.<br>
        <a href="#" onclick="go('write')" style="color:#e07b54;font-weight:600">Write your first story!</a></p></div>`
    : myPosts.map(p => profileCard(p, true)).join('');

  // Liked posts grid
  const lg = document.getElementById('profLikedGrid');
  lg.innerHTML = !likedPosts.length
    ? `<div class="empty-tab"><div class="ei">♡</div>
        <p>You haven't liked any posts yet.<br>
        <a href="#" onclick="go('home')" style="color:#e07b54;font-weight:600">Explore stories!</a></p></div>`
    : likedPosts.map(p => profileCard(p, false)).join('');
}

function profileCard(p, isOwn) {
  const c = p.category || 'General';
  return `<div class="pcard" onclick="openPost(${p.id})">
    <div class="pcard-img" style="background:${GRAD[c]||GRAD.General}">
      <div class="pl">${esc(p.title[0])}</div>
      <span class="cat-tag" style="font-size:.58rem;padding:3px 8px">${esc(c)}</span>
    </div>
    <div class="pcard-body">
      <h4>${esc(p.title)}</h4>
      <p>${esc(p.content)}</p>
    </div>
    <div class="pcard-foot">
      <span>${fmt(p.created_at)}</span>
      <span>♥ ${p.likes||0}</span>
    </div>
    ${isOwn ? `<div class="pcard-del-wrap">
      <button class="pcard-del" onclick="event.stopPropagation();deletePostById(${p.id})">🗑 Delete</button>
    </div>` : ''}
  </div>`;
}

function switchTab(tab, btn) {
  document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.profile-section').forEach(s => s.classList.remove('active'));
  document.getElementById('tab-' + tab).classList.add('active');
  btn.classList.add('active');
}

// ── INIT ──────────────────────────────────────────────────────
async function init() {
  // Check if already logged in (PHP session)
  const r = await api('auth.php', { action:'me' }, 'GET');
  if (r.ok) { me = r.user; updateNav(); }
  else updateNav();
  renderPosts();
}

init();