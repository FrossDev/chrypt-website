(() => {
  "use strict";
  const auth=globalThis.ChryptAccount;
  const $=id=>document.getElementById(id);
  const page=document.body.dataset.page;
  const pendingKey='chryptPendingEmailAction';
  const status=message=>{$('account-status').textContent=message;};
  let linkToken=null;
  if(page==='authorize'){const id=new URLSearchParams(location.search).get('request');if(id&&/^[A-Za-z0-9_-]{43}$/.test(id))sessionStorage.setItem('chryptOAuthRequest',id);}

  function captureLink(purpose) {
    const supplied=new URLSearchParams(location.hash.slice(1)).get('token');
    if(location.hash)history.replaceState(null,'',location.pathname+location.search);
    try {
      if(supplied&&/^[A-Za-z0-9_-]{43}$/.test(supplied))sessionStorage.setItem(pendingKey,JSON.stringify({token:supplied,purpose,createdAt:Date.now()}));
      const saved=JSON.parse(sessionStorage.getItem(pendingKey)||'null');
      if(saved?.purpose===purpose&&Date.now()-saved.createdAt<30*60000&&/^[A-Za-z0-9_-]{43}$/.test(saved.token))return saved.token;
    } catch {}
    return null;
  }
  if(page==='verify')linkToken=captureLink('verify');
  if(page==='reset-password')linkToken=captureLink('reset');

  function clearRecovery() {
    document.querySelectorAll('[data-recovery-result]').forEach(node=>{node.hidden=true;});
    if($('account-issued-recovery'))$('account-issued-recovery').value='';
  }
  function showRecovery(code) {
    if(!code||!$('account-issued-recovery'))return;
    $('account-issued-recovery').value=code;
    document.querySelector('[data-recovery-result]').hidden=false;
  }
  function render() {
    const user=auth.user();
    if(page==='account'){
      $('resume-extension').hidden=!sessionStorage.getItem('chryptOAuthRequest');
      $('account-email-display').textContent=user?.email||'No email added yet';
      $('resend-verification').disabled=!user?.email;
      if(user?.email)$('account-email').value=user.email;
      $('email-enrollment').open=Boolean(user&&!user.email);
    }
    if(page==='verify'){
      $('verify-email').disabled=!auth.isLoggedIn()||!linkToken||auth.isVerified();
      if(auth.isVerified())status('Your email is verified. You can get your beta key.');
      else if(!linkToken)status('Open the verification link in your email, or request a new one from your Account page.');
    }
  }
  function bindForm(id,handler) {
    const form=$(id);
    if(!form)return;
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const button=form.querySelector('button[type="submit"]');
      if(button.disabled)return;
      button.disabled=true;
      try {
        if(!auth.storageAvailable())throw Error('Allow site storage so your login can be kept while moving between account pages.');
        await handler();
      }catch(error){status(error.message);}
      finally{
        form.querySelectorAll('input[type="password"]').forEach(field=>{field.value='';});
        button.disabled=false;
      }
    });
  }
  function passwordsMatch(first,second) {
    if($(first).value!==$(second).value)throw Error('The passwords do not match.');
    return $(first).value;
  }
  function goAfterLogin() {
    const next=new URLSearchParams(location.search).get('next');
    const routes={beta:'beta.html',verify:'verify-email.html',account:'account.html',authorize:'authorize.html'};
    location.assign(Object.prototype.hasOwnProperty.call(routes,next)?routes[next]:'account.html');
  }

  addEventListener('chrypt-account-changed',()=>{
    if(!auth.isLoggedIn()){
      clearRecovery();
      document.querySelectorAll('input[type="password"]').forEach(field=>{field.value='';});
    }
    render();
  });

  async function init() {
    await auth.ready;
    render();
    bindForm('login-form',async()=>{
      status('Logging in?');
      const result=await auth.request('account/login',{username:$('login-identity').value.trim(),password:$('login-password').value},false);
      auth.accept(result);
      goAfterLogin();
    });
    bindForm('signup-form',async()=>{
      const password=passwordsMatch('account-password','account-confirm');
      status('Creating your account and requesting verification email?');
      const result=await auth.request('account/signup',{email:$('signup-email').value.trim(),password},false);
      auth.accept(result);
      $('signup-success').hidden=false;
      showRecovery(result.recoveryCode);
      status(result.verificationSent?'Account created. Check your inbox for the verification link.':'Account created, but the verification email could not be sent. Open your Account page and retry later.');
    });
    bindForm('email-form',async()=>{
      status('Saving your email and requesting verification?');
      try{
        await auth.request('account/email',{email:$('account-email').value.trim(),password:$('email-password').value});
        await auth.refresh();
        status('Verification email sent. Check your inbox.');
      }catch(error){
        if(error.code==='email_delivery_failed')await auth.refresh();
        throw error;
      }
    });
    bindForm('forgot-form',async()=>{
      status('Requesting a reset email?');
      await auth.request('account/recovery-email',{email:$('forgot-email').value.trim()},false);
      status('If an account uses that email address, a reset link has been requested. Check your inbox and spam folder.');
    });
    bindForm('recovery-form',async()=>{
      const password=passwordsMatch('recovery-password','recovery-confirm');
      const result=await auth.request('account/recover',{username:$('recovery-identity').value.trim(),password,recoveryCode:$('recovery-code').value.trim()},false);
      $('recovery-code').value='';
      auth.accept(result);
      showRecovery(result.recoveryCode);
      status('Account recovered. Save the replacement recovery code, then open your Account page.');
    });
    bindForm('reset-password-form',async()=>{
      if(!linkToken)throw Error('Open the password-reset link from your email or request a new one.');
      const password=passwordsMatch('account-password','account-confirm');
      const result=await auth.request('account/reset-password',{token:linkToken,password},false);
      auth.accept(result);
      sessionStorage.removeItem(pendingKey);linkToken=null;
      showRecovery(result.recoveryCode);
      $('reset-password-form').hidden=true;
      status('Password reset. Other sessions were logged out. Your product key is unchanged.');
    });
    if($('resend-verification'))$('resend-verification').addEventListener('click',async()=>{
      const button=$('resend-verification');button.disabled=true;
      try{
        await auth.request('account/verification-email');
        status('Verification email sent. The link expires in 30 minutes.');
      }catch(error){status(error.message);}
      finally{button.disabled=false;}
    });
    if($('verify-email'))$('verify-email').addEventListener('click',async()=>{
      const button=$('verify-email');button.disabled=true;
      try{
        await auth.request('account/verify-email',{token:linkToken});
        sessionStorage.removeItem(pendingKey);linkToken=null;
        await auth.refresh();
        status('Email verified. You can now get your beta key.');
      }catch(error){status(error.message);render();}
    });
    if($('account-logout'))$('account-logout').addEventListener('click',async()=>{
      const button=$('account-logout');button.disabled=true;
      try{await auth.logout();status('Logged out.');}
      catch(error){status(error.message);}
      finally{button.disabled=false;}
    });
    if($('account-copy-recovery'))$('account-copy-recovery').addEventListener('click',async()=>{
      const field=$('account-issued-recovery');
      try{await navigator.clipboard.writeText(field.value);status('Recovery code copied. Keep it safe.');}
      catch{field.select();status(document.execCommand('copy')?'Recovery code copied.':'Select and copy the recovery code.');}
    });
    if($('connect-extension')){
      $('connect-extension').disabled=!auth.isVerified()||!sessionStorage.getItem('chryptOAuthRequest');
      $('connect-extension').addEventListener('click',async()=>{
        const button=$('connect-extension');button.disabled=true;
        try{
          const result=await auth.request('account/oauth-authorize',{requestId:sessionStorage.getItem('chryptOAuthRequest'),replaceExisting:$('replace-device').checked});
          const redirect=new URL(result.redirect_uri);
          if(!/^https:\/\/[a-p]{32}\.chromiumapp\.org\/chrypt-login\?/.test(redirect.href))throw Error('Invalid extension callback.');
          sessionStorage.removeItem('chryptOAuthRequest');location.assign(redirect.href);
        }catch(error){status(error.message);button.disabled=false;}
      });
    }
    if($('disconnect-extension'))$('disconnect-extension').addEventListener('click',async()=>{
      try{await auth.request('account/extension-disconnect');status('Extension device disconnected.');}catch(error){status(error.message);}
    });
    document.querySelectorAll('[data-submit]').forEach(button=>{button.disabled=false;});
    if(page==='reset-password'&&!linkToken)status('Open your reset link from email, or request a new link.');
    document.addEventListener('visibilitychange',()=>{
      if(document.visibilityState==='visible'&&page==='account'&&auth.isLoggedIn()&&!auth.isVerified())auth.refresh().catch(error=>status(error.message));
    });
    document.documentElement.dataset.accountReady='true';
  }
  init().catch(error=>status(error.message));
})();
