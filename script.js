// script.js — logic for the multi-file version
const postsKey = 'faiz_posts_v2';
const postsList = document.getElementById('postsList');
const postForm = document.getElementById('postForm');
const titleInput = document.getElementById('titleInput');
const contentInput = document.getElementById('contentInput');
const tagsInput = document.getElementById('tagsInput');
const imageInput = document.getElementById('imageInput');
const searchInput = document.getElementById('searchInput');
const clearBtn = document.getElementById('clearBtn');
const fillSample = document.getElementById('fillSample');
const toggleTheme = document.getElementById('toggleTheme');
const yearEl = document.getElementById('year');

const modal = document.getElementById('modal');
const editForm = document.getElementById('editForm');
const editTitle = document.getElementById('editTitle');
const editContent = document.getElementById('editContent');
const editTags = document.getElementById('editTags');
const editImage = document.getElementById('editImage');
const cancelEdit = document.getElementById('cancelEdit');

yearEl.textContent = new Date().getFullYear();

function loadPosts(){
  try{
    return JSON.parse(localStorage.getItem(postsKey)) || [];
  }catch(e){ return []; }
}
function savePosts(arr){
  localStorage.setItem(postsKey, JSON.stringify(arr));
}
function uid(){ return Date.now() + Math.floor(Math.random()*1000); }

function shortText(s, n=200){
  return s.length>n ? s.slice(0,n).trim()+ '…' : s;
}

function renderPosts(filter=''){
  const list = loadPosts().slice().reverse();
  const f = filter.trim().toLowerCase();
  postsList.innerHTML = '';
  const filtered = list.filter(p=>{
    if(!f) return true;
    return p.title.toLowerCase().includes(f) || p.content.toLowerCase().includes(f) || (p.tags||[]).join(',').toLowerCase().includes(f);
  });
  if(filtered.length===0){
    postsList.innerHTML = '<div class="card">هیچ نوشته‌ای پیدا نشد.</div>';
    return;
  }
  filtered.forEach(p=>{
    const el = document.createElement('article');
    el.className = 'post card';
    const thumb = p.image ? `<img src="${p.image}" alt="" class="thumb">` : `<div class="thumb"></div>`;
    el.innerHTML = `
      ${thumb}
      <div class="body">
        <h3>${escapeHtml(p.title)}</h3>
        <div class="meta"><span>${new Date(p.date).toLocaleString('fa-IR')}</span><span style="margin-inline:6px">•</span><div class="tags">${(p.tags||[]).map(t=>`<span class="tag">${escapeHtml(t)}</span>`).join('')}</div></div>
        <p>${escapeHtml(shortText(p.content, 300))}</p>
        <div class="post-actions">
          <button class="btn" data-action="view" data-id="${p.id}">نمایش کامل</button>
          <button class="btn ghost" data-action="edit" data-id="${p.id}">ویرایش</button>
          <button class="btn ghost" data-action="delete" data-id="${p.id}">حذف</button>
          <button class="btn ghost" data-action="send" data-id="${p.id}">ارسال به سرور</button>
        </div>
      </div>
    `;
    postsList.appendChild(el);
  });
}

function escapeHtml(s){
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function addPost(e){
  e.preventDefault();
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  if(!title || !content) return alert('عنوان و متن را وارد کنید.');
  const tags = tagsInput.value.split(',').map(t=>t.trim()).filter(Boolean);
  // handle image (may be not loaded yet)
  const file = imageInput.files[0];
  if(file){
    const reader = new FileReader();
    reader.onload = () => {
      createAndSavePost(title, content, tags, reader.result);
    };
    reader.readAsDataURL(file);
  } else {
    createAndSavePost(title, content, tags, null);
  }
}

function createAndSavePost(title, content, tags, dataUrl){
  const posts = loadPosts();
  const post = { id: uid(), title, content, tags, image: dataUrl, date: new Date().toISOString() };
  posts.push(post);
  savePosts(posts);
  postForm.reset();
  renderPosts(searchInput.value);
}

function deletePost(id){
  if(!confirm('آیا از حذف این نوشته مطمئن هستید؟')) return;
  const posts = loadPosts().filter(p=>p.id !== id);
  savePosts(posts);
  renderPosts(searchInput.value);
}

function viewFull(id){
  const posts = loadPosts();
  const p = posts.find(x=>x.id===id);
  if(!p) return alert('نوشته پیدا نشد.');
  const win = window.open('', '_blank', 'noopener,noreferrer');
  win.document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><title>${escapeHtml(p.title)}</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:Vazirmatn, Tahoma; padding:18px; background:#071224; color:#eef;">`);
  win.document.write(`<h1>${escapeHtml(p.title)}</h1><div style="color:#9aa4b2">${new Date(p.date).toLocaleString('fa-IR')}</div><hr>`);
  if(p.image) win.document.write(`<img src="${p.image}" style="max-width:100%;height:auto;border-radius:8px;margin:10px 0;">`);
  win.document.write(`<div style="margin-top:10px;white-space:pre-wrap">${escapeHtml(p.content)}</div>`);
  win.document.write('</body></html>');
  win.document.close();
}

// EDIT FLOW
let editingId = null;
function openEditModal(id){
  const posts = loadPosts();
  const p = posts.find(x=>x.id===id);
  if(!p) return alert('نوشته پیدا نشد.');
  editingId = id;
  editTitle.value = p.title;
  editContent.value = p.content;
  editTags.value = (p.tags||[]).join(',');
  modal.classList.remove('hidden');
  modal.setAttribute('aria-hidden','false');
}

editForm.addEventListener('submit', (e)=>{
  e.preventDefault();
  if(!editingId) return;
  const title = editTitle.value.trim();
  const content = editContent.value.trim();
  const tags = editTags.value.split(',').map(t=>t.trim()).filter(Boolean);
  const file = editImage.files[0];
  const posts = loadPosts();
  const idx = posts.findIndex(p=>p.id===editingId);
  if(idx===-1) return alert('نوشته پیدا نشد.');
  function finalize(imageData){
    posts[idx].title = title;
    posts[idx].content = content;
    posts[idx].tags = tags;
    if(imageData !== undefined) posts[idx].image = imageData;
    posts[idx].date = new Date().toISOString();
    savePosts(posts);
    closeModal();
    renderPosts(searchInput.value);
  }
  if(file){
    const reader = new FileReader();
    reader.onload = ()=> finalize(reader.result);
    reader.readAsDataURL(file);
  } else {
    finalize(undefined);
  }
});

cancelEdit.addEventListener('click', closeModal);

function closeModal(){
  editingId = null;
  editForm.reset();
  modal.classList.add('hidden');
  modal.setAttribute('aria-hidden','true');
}

// Delegated actions (view/edit/delete/send)
postsList.addEventListener('click', (e)=>{
  const btn = e.target.closest('button');
  if(!btn) return;
  const action = btn.getAttribute('data-action');
  const id = Number(btn.getAttribute('data-id'));
  if(action === 'view') viewFull(id);
  else if(action === 'edit') openEditModal(id);
  else if(action === 'delete') deletePost(id);
  else if(action === 'send') sendToServer(id, btn);
});

function sendToServer(id, btn){
  const posts = loadPosts();
  const p = posts.find(x=>x.id===id);
  if(!p) return alert('نوشته پیدا نشد.');
  btn.disabled = true;
  btn.textContent = 'در حال ارسال...';
  // نمونه ارسال به jsonplaceholder (فقط برای آزمایش)
  fetch('https://jsonplaceholder.typicode.com/posts', {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ title: p.title, body: p.content, tags: p.tags })
  }).then(r=>r.json()).then(res=>{
    alert('ارسال موفق (نمونه): شناسهٔ سرور: ' + (res.id || '(بدون id)'));
  }).catch(err=>{
    alert('ارسال ناموفق: ' + err);
  }).finally(()=>{ btn.disabled=false; btn.textContent='ارسال به سرور'; });
}

// helpers
function escapeHtml(s){
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// theme
function applySavedTheme(){
  const t = localStorage.getItem('faiz_theme') || 'light';
  document.body.classList.toggle('dark', t === 'dark');
  toggleTheme.textContent = t === 'dark' ? 'تم روشن' : 'تم تاریک';
}
toggleTheme.addEventListener('click', ()=>{
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem('faiz_theme', isDark ? 'dark' : 'light');
  toggleTheme.textContent = isDark ? 'تم روشن' : 'تم تاریک';
});

// init sample data
(function init(){
  const exists = loadPosts();
  if(exists.length === 0){
    const sample = [
      {id: uid()-2000, title:'خوش‌آمدید به وبلاگ فایز', content:'این یک نمونه است. می‌توانید نوشته‌ها را اضافه، ویرایش یا حذف کنید.', tags:['معرفی'], image:null, date:new Date(Date.now()-3600*1000).toISOString()},
      {id: uid()-1000, title:'راهنمای سریع', content:'از دکمهٔ ویرایش برای ویرایش نوشته و از ارسال به سرور برای تست استفاده کنید.', tags:['راهنما'], image:null, date:new Date(Date.now()-1800*1000).toISOString()}
    ];
    savePosts(sample);
  }
  renderPosts();
  applySavedTheme();
})();

postForm.addEventListener('submit', addPost);
searchInput.addEventListener('input', ()=> renderPosts(searchInput.value));
clearBtn.addEventListener('click', ()=>{
  if(confirm('پاک کردن همه نوشته‌ها — آیا مطمئن هستید؟')){
    localStorage.removeItem(postsKey);
    renderPosts();
  }
});
fillSample.addEventListener('click', ()=>{
  titleInput.value = 'نمونه نوشته دربارهٔ شروع برنامه‌نویسی';
  contentInput.value = 'این یک نوشتهٔ نمونه است تا ببینید چگونه محتوای شما در این قالب نمایش داده می‌شود. با HTML و JavaScript ساده نوشته‌ها در مرورگر ذخیره می‌شوند.';
  tagsInput.value = 'نمونه,برنامه‌نویسی';
});
