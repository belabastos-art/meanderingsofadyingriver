(function(){

const page2 = document.getElementById('page-2');
let triggered = false;

new IntersectionObserver((entries)=>{
  if(entries[0].isIntersecting && !triggered){
    triggered=true;
    if(typeof window.startSketch==='function') window.startSketch();
  }
},{ threshold:0.5 }).observe(page2);

const p3text = document.querySelector('.page-3-text');
if(p3text){
  new IntersectionObserver((entries)=>{
    if(entries[0].isIntersecting) p3text.classList.add('visible');
  },{ threshold:0.4 }).observe(p3text);
}

})()