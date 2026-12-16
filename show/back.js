// مراس: زر رجوع إلى صفحة العرض، يظهر فقط عند الوصول من /show/
(function(){
  try{
    var k='miras_from_show';
    if(/\/show\/?(index\.html)?$/.test(new URL(document.referrer||'x:').pathname)) sessionStorage.setItem(k,'1');
    if(sessionStorage.getItem(k)!=='1') return;
    var a=document.createElement('a'); a.href='../show/'; a.textContent='↩ القائمة';
    a.setAttribute('style','position:fixed;bottom:16px;left:16px;z-index:9999;background:#E2B54E;color:#0b3a29;font:700 16px "Readex Pro",system-ui,sans-serif;padding:10px 16px;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.35)');
    (document.body?Promise.resolve():new Promise(function(r){addEventListener('DOMContentLoaded',r)})).then(function(){document.body.appendChild(a)});
  }catch(e){}
})();
