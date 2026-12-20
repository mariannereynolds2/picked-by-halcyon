(() => {
  const form=document.querySelector('[data-author-news]');
  if(!form)return;
  const status=form.querySelector('[role=status]'),button=form.querySelector('button');
  const link=location.hash.match(/^#(confirm|remove)=([a-f0-9]{64})$/);
  window.addEventListener('hashchange',()=>{
    if(/^#(confirm|remove)=/.test(location.hash))location.reload();
  });
  if(link){
    form.querySelector('fieldset').disabled=true;
    form.querySelector('fieldset').hidden=true;
    button.textContent=link[1]==='confirm'?'Confirm subscription':'Withdraw my signup';
    status.textContent=link[1]==='confirm'?'Confirm to share your email with '+form.dataset.name+' for this newsletter.':'Remove your email from this author’s list at Halcyon.';
    form.scrollIntoView({block:'center'});
    button.focus({preventScroll:true});
  }
  form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(button.disabled)return;
    const data=link?{op:link[1],token:link[2]}:{op:'join',email:form.elements.email.value,consent:form.elements.consent.checked,website:form.elements.website.value};
    button.disabled=true;
    status.textContent='Please wait…';
    try{
      const res=await fetch('/api/pbh/author-news',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,author:form.dataset.author})});
      const result=await res.json();
      if(!res.ok||!result.ok){status.textContent=result.error||'Please try again later.';button.disabled=false;return}
      form.reset();
      form.querySelector('fieldset').hidden=true;
      button.hidden=true;
      if(link)history.replaceState(null,'',location.pathname+'#newsletter');
      status.textContent=data.op==='confirm'?'Thank you! Your subscription to '+form.dataset.name+'’s newsletter is confirmed.':data.op==='remove'?'Your signup has been removed. If you already receive the author’s emails, please unsubscribe in those emails too.':'Check your inbox and spam folder for a confirmation link. If you’re already subscribed, you’re all set.';
    }catch{status.textContent='We couldn’t connect. Please try again.';button.disabled=false}
  });
})();
