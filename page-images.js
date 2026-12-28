window.PAGE_IMAGES = window.PAGE_IMAGES || {};
window.PAGE_IMAGES_READY = (async()=>{for(const name of ["page-images-1.js","page-images-2.js","page-images-3.js","page-images-4.js"]){await new Promise((resolve,reject)=>{const s=document.createElement("script");s.src="./"+name;s.onload=resolve;s.onerror=()=>reject(new Error("Failed "+name));document.head.appendChild(s);});}})();
