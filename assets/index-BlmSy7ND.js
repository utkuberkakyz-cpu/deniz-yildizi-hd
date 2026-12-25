var re=Object.defineProperty;var ne=(r,e,t)=>e in r?re(r,e,{enumerable:!0,configurable:!0,writable:!0,value:t}):r[e]=t;var a=(r,e,t)=>ne(r,typeof e!="symbol"?e+"":e,t);import{H as k}from"./hls-C2Nmvlkj.js";(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))i(s);new MutationObserver(s=>{for(const n of s)if(n.type==="childList")for(const o of n.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&i(o)}).observe(document,{childList:!0,subtree:!0});function t(s){const n={};return s.integrity&&(n.integrity=s.integrity),s.referrerPolicy&&(n.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?n.credentials="include":s.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function i(s){if(s.ep)return;s.ep=!0;const n=t(s);fetch(s.href,n)}})();/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ee=(r,e,t=[])=>{const i=document.createElementNS("http://www.w3.org/2000/svg",r);return Object.keys(e).forEach(s=>{i.setAttribute(s,String(e[s]))}),t.length&&t.forEach(s=>{const n=ee(...s);i.appendChild(n)}),i};var ae=([r,e,t])=>ee(r,e,t);/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const oe=r=>Array.from(r.attributes).reduce((e,t)=>(e[t.name]=t.value,e),{}),le=r=>typeof r=="string"?r:!r||!r.class?"":r.class&&typeof r.class=="string"?r.class.split(" "):r.class&&Array.isArray(r.class)?r.class:"",ce=r=>r.flatMap(le).map(t=>t.trim()).filter(Boolean).filter((t,i,s)=>s.indexOf(t)===i).join(" "),de=r=>r.replace(/(\w)(\w*)(_|-|\s*)/g,(e,t,i)=>t.toUpperCase()+i.toLowerCase()),W=(r,{nameAttr:e,icons:t,attrs:i})=>{var b;const s=r.getAttribute(e);if(s==null)return;const n=de(s),o=t[n];if(!o)return console.warn(`${r.outerHTML} icon name was not found in the provided icons object.`);const l=oe(r),[u,d,p]=o,v={...d,"data-lucide":s,...i,...l},y=ce(["lucide",`lucide-${s}`,l,i]);y&&Object.assign(v,{class:y});const f=ae([u,v,p]);return(b=r.parentNode)==null?void 0:b.replaceChild(f,r)};/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const M={xmlns:"http://www.w3.org/2000/svg",width:24,height:24,viewBox:"0 0 24 24",fill:"none",stroke:"currentColor","stroke-width":2,"stroke-linecap":"round","stroke-linejoin":"round"};/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const he=["svg",M,[["path",{d:"M20 6 9 17l-5-5"}]]];/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ue=["svg",M,[["path",{d:"m15 18-6-6 6-6"}]]];/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const pe=["svg",M,[["path",{d:"m9 18 6-6-6-6"}]]];/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const me=["svg",M,[["polygon",{points:"6 3 20 12 6 21 6 3"}]]];/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ve=["svg",M,[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}]]];/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const fe=["svg",M,[["circle",{cx:"11",cy:"11",r:"8"}],["path",{d:"m21 21-4.3-4.3"}]]];/**
 * @license lucide v0.469.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const be=({icons:r={},nameAttr:e="data-lucide",attrs:t={}}={})=>{if(!Object.values(r).length)throw new Error(`Please provide an icons object.
If you want to use all the icons you can import it like:
 \`import { createIcons, icons } from 'lucide';
lucide.createIcons({icons});\``);if(typeof document>"u")throw new Error("`createIcons()` only works in a browser environment.");const i=document.querySelectorAll(`[${e}]`);if(Array.from(i).forEach(s=>W(s,{nameAttr:e,icons:r,attrs:t})),e==="data-lucide"){const s=document.querySelectorAll("[icon-name]");s.length>0&&(console.warn("[Lucide] Some icons were found with the now deprecated icon-name attribute. These will still be replaced for backwards compatibility, but will no longer be supported in v1.0 and you should switch to data-lucide"),Array.from(s).forEach(n=>W(n,{nameAttr:"icon-name",icons:r,attrs:t})))}};function _(r){const t=r.trim().replace(",",".").split(":").map(i=>Number(i));return t.some(i=>Number.isNaN(i))?NaN:t.length===3?t[0]*3600+t[1]*60+t[2]:t.length===2?t[0]*60+t[1]:t.length===1?t[0]:NaN}function ge(r,e){const t=[],s=r.replace(/\r\n/g,`
`).replace(/\r/g,`
`).split(/\n{2,}/);let n;try{n=new URL(e,window.location.href).href}catch{n=window.location.href}for(const o of s){const l=o.split(`
`).map(g=>g.trim()).filter(g=>g.length>0);if(l.length===0||l[0].startsWith("WEBVTT")||l[0].startsWith("NOTE")||l[0].startsWith("STYLE")||l[0].startsWith("REGION"))continue;const u=l.findIndex(g=>g.includes("-->"));if(u===-1||u+1>=l.length)continue;const d=l[u],[p,v]=d.split("-->");if(!p||!v)continue;const y=v.trim().split(/\s+/)[0],f=_(p),b=_(y);if(Number.isNaN(f)||Number.isNaN(b)||b<=f)continue;const V=l[u+1];if(!V)continue;const[R,K]=V.split("#");if(!R)continue;let H;try{H=new URL(R.trim(),n).href}catch{H=R.trim()}const S={start:f,end:b,url:H};if(K){const g=K.match(/xywh=(\d+),(\d+),(\d+),(\d+)/i);g&&(S.x=Number(g[1]),S.y=Number(g[2]),S.w=Number(g[3]),S.h=Number(g[4]))}t.push(S)}return t.sort((o,l)=>o.start-l.start),t}async function ye(r,e){if(!r)return[];try{const t=await fetch(r,{signal:e});if(!t.ok)return[];const i=await t.text();return ge(i,r)}catch{return[]}}function we(r,e){if(r.length===0||Number.isNaN(e)||e<0)return null;let t=0,i=r.length-1;for(;t<=i;){const n=t+i>>>1,o=r[n];if(e<o.start)i=n-1;else if(e>=o.end)t=n+1;else return o}const s=r[r.length-1];return e>=s.start&&e<=s.end+.5?s:null}const w={volume:"dy_player_volume",muted:"dy_player_muted",eyeComfort:"dy_player_eye_comfort",speed:"dy_player_speed"},G=[.5,.75,1,1.25,1.5,1.75,2],h={play:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.5 4.8a1.2 1.2 0 0 1 1.82-1.03l11.4 7.2a1.2 1.2 0 0 1 0 2.06l-11.4 7.2A1.2 1.2 0 0 1 6.5 19.2V4.8Z"/></svg>',pause:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4"/></svg>',back10:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><text x="12" y="15.2" text-anchor="middle" fill="currentColor" stroke="none" font-size="7.4" font-weight="700" font-family="inherit">10</text></svg>',forward10:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/><text x="12" y="15.2" text-anchor="middle" fill="currentColor" stroke="none" font-size="7.4" font-weight="700" font-family="inherit">10</text></svg>',prevEp:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="5" y="5.5" width="2.4" height="13" rx="1"/><path d="M18.3 6.2a1 1 0 0 0-1.54-.84l-8.2 5.8a1 1 0 0 0 0 1.68l8.2 5.8a1 1 0 0 0 1.54-.84V6.2Z"/></svg>',nextEp:'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="16.6" y="5.5" width="2.4" height="13" rx="1"/><path d="M5.7 6.2a1 1 0 0 1 1.54-.84l8.2 5.8a1 1 0 0 1 0 1.68l-8.2 5.8a1 1 0 0 1-1.54-.84V6.2Z"/></svg>',volHigh:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.8a9 9 0 0 1 0 12.4"/></svg>',volLow:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',volMute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z" fill="currentColor" stroke="none"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/></svg>',eyeComfort:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6.5 6.5 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',episodes:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.2"/><path d="M8 10h8"/><path d="M8 14h5"/></svg>',pip:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="15" rx="2.2"/><rect x="11.5" y="11" width="7.2" height="5.4" rx="1" fill="currentColor" stroke="none"/></svg>',theater:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="6" width="19" height="12" rx="2"/></svg>',theaterExit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="6.5" width="15" height="11" rx="2"/><path d="M2 10v4"/><path d="M22 10v4"/></svg>',fullscreen:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/></svg>',fullscreenExit:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/><path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/></svg>',lock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/></svg>',unlock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 7.4-2.1"/></svg>',close:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>',check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',retry:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>'};function C(r){if(!Number.isFinite(r)||r<0)return"0:00";const e=Math.floor(r),t=Math.floor(e/3600),i=Math.floor(e%3600/60),n=(e%60).toString().padStart(2,"0");return t>0?`${t}:${i.toString().padStart(2,"0")}:${n}`:`${i}:${n}`}function F(r){return r.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function X(r,e){try{const t=window.localStorage.getItem(r);if(t===null)return e;const i=Number(t);return Number.isFinite(i)?i:e}catch{return e}}function Y(r,e){try{const t=window.localStorage.getItem(r);return t===null?e:t==="true"}catch{return e}}function $(r,e){try{window.localStorage.setItem(r,e)}catch{}}function Z(r){return r.split("?")[0].split("#")[0].toLowerCase().endsWith(".m3u8")}class Ee{constructor(e,t){a(this,"container");a(this,"callbacks");a(this,"root");a(this,"video");a(this,"stageEl");a(this,"spinnerEl");a(this,"centerFeedbackEl");a(this,"rippleLeftEl");a(this,"rippleRightEl");a(this,"toastEl");a(this,"errorOverlayEl");a(this,"errorMsgEl");a(this,"errorRetryBtn");a(this,"lockOverlayEl");a(this,"unlockBtn");a(this,"autoNextEl");a(this,"autoNextTitleEl");a(this,"autoNextCountEl");a(this,"autoNextBarFillEl");a(this,"autoNextNowBtn");a(this,"autoNextCancelBtn");a(this,"topTitleEl");a(this,"topSubtitleEl");a(this,"nativeFsBtn");a(this,"lockBtn");a(this,"drawerToggleBtn");a(this,"timelineEl");a(this,"bufferedEl");a(this,"playedEl");a(this,"thumbEl");a(this,"previewEl");a(this,"previewImgEl");a(this,"previewTimeEl");a(this,"playPauseBtn");a(this,"prevBtn");a(this,"back10Btn");a(this,"forward10Btn");a(this,"nextBtn");a(this,"muteBtn");a(this,"volumeSlider");a(this,"timeDisplayEl");a(this,"speedBtn");a(this,"speedMenuEl");a(this,"qualityBtn");a(this,"qualityMenuEl");a(this,"eyeComfortBtn");a(this,"pipBtn");a(this,"theaterBtn");a(this,"fullscreenBtn");a(this,"drawerBackdropEl");a(this,"drawerEl");a(this,"drawerListEl");a(this,"drawerCloseBtn");a(this,"controlsEl");a(this,"hls",null);a(this,"currentEpisode",null);a(this,"allEpisodes",[]);a(this,"thumbnails",[]);a(this,"vttAbortController",null);a(this,"isDestroyed",!1);a(this,"isTheater",!1);a(this,"isImmersiveFs",!1);a(this,"isLocked",!1);a(this,"isDrawerOpen",!1);a(this,"isScrubbing",!1);a(this,"isHoveringControls",!1);a(this,"openMenu",null);a(this,"eyeComfort");a(this,"savedVolume");a(this,"savedMuted");a(this,"playbackRate");a(this,"lastReportedTime",-1);a(this,"pendingStartTime",0);a(this,"networkRecoverAttempts",0);a(this,"mediaRecoverAttempts",0);a(this,"controlsHideTimer",null);a(this,"toastTimer",null);a(this,"unlockFadeTimer",null);a(this,"centerFeedbackTimer",null);a(this,"rippleLeftTimer",null);a(this,"rippleRightTimer",null);a(this,"autoNextInterval",null);a(this,"autoNextSecondsLeft",0);a(this,"lastTapTime",0);a(this,"lastTapZone",null);a(this,"accumulatedSeek",0);a(this,"singleTapTimer",null);a(this,"handleKeyDownBound");a(this,"handleFullscreenChangeBound");a(this,"handleDocumentClickBound");this.container=e,this.callbacks=t,this.savedVolume=Math.min(1,Math.max(0,X(w.volume,.9))),this.savedMuted=Y(w.muted,!1),this.eyeComfort=Y(w.eyeComfort,!1);const i=X(w.speed,1);this.playbackRate=G.includes(i)?i:1,this.handleKeyDownBound=this.handleKeyDown.bind(this),this.handleFullscreenChangeBound=this.handleFullscreenChange.bind(this),this.handleDocumentClickBound=this.handleDocumentClick.bind(this),this.renderShell(),this.bindEvents(),this.applyInitialPreferences()}loadEpisode(e,t,i){if(this.isDestroyed)return;if(this.cancelAutoNext(),this.closeMenus(),this.hideError(),this.currentEpisode=e,this.allEpisodes=i,this.pendingStartTime=Number.isFinite(t)&&t>0?t:0,this.lastReportedTime=-1,this.networkRecoverAttempts=0,this.mediaRecoverAttempts=0,this.topTitleEl.textContent=`${e.season}. Sezon ${e.episode}. Bölüm — ${e.title}`,this.topSubtitleEl.textContent=e.subtitle??"",this.topSubtitleEl.hidden=!e.subtitle,this.qualityBtn.textContent=e.quality||"HD",this.updatePrevNextState(),this.renderEpisodeDrawer(),e.posterUrl?this.video.poster=e.posterUrl:this.video.removeAttribute("poster"),this.thumbnails=[],this.vttAbortController&&(this.vttAbortController.abort(),this.vttAbortController=null),e.thumbnailsVtt&&(this.vttAbortController=new AbortController,ye(e.thumbnailsVtt,this.vttAbortController.signal).then(n=>{var o;!this.isDestroyed&&((o=this.currentEpisode)==null?void 0:o.id)===e.id&&(this.thumbnails=n)})),this.destroyHls(),this.renderQualityMenu([]),!e.streamUrl||e.streamUrl.trim()===""){this.video.pause(),this.video.removeAttribute("src"),this.video.load(),this.setLoading(!1),this.updateTimeUI(0,e.duration||0),this.showError("Bu bölümün video akışı henüz eklenmedi. Hazır olduğunda burada anında izleyebilirsin.",!1);return}this.setLoading(!0),this.showControls();const s=e.streamUrl.trim();Z(s)&&this.video.canPlayType("application/vnd.apple.mpegurl")?this.attachDirectSource(s):Z(s)&&k.isSupported()?this.attachHls(s):this.attachDirectSource(s)}destroy(){this.isDestroyed||(this.isDestroyed=!0,this.destroyHls(),this.vttAbortController&&(this.vttAbortController.abort(),this.vttAbortController=null),this.clearTimer(this.controlsHideTimer),this.clearTimer(this.toastTimer),this.clearTimer(this.unlockFadeTimer),this.clearTimer(this.centerFeedbackTimer),this.clearTimer(this.rippleLeftTimer),this.clearTimer(this.rippleRightTimer),this.clearTimer(this.singleTapTimer),this.cancelAutoNext(),document.removeEventListener("keydown",this.handleKeyDownBound),document.removeEventListener("fullscreenchange",this.handleFullscreenChangeBound),document.removeEventListener("webkitfullscreenchange",this.handleFullscreenChangeBound),document.removeEventListener("click",this.handleDocumentClickBound),document.body.classList.remove("cp-body-locked"),this.video.pause(),this.video.removeAttribute("src"),this.video.load(),this.container.innerHTML="")}renderShell(){this.container.innerHTML=`
      <div class="cp-root" tabindex="0" role="region" aria-label="Deniz Yıldızı HD Video Oynatıcı">
        <div class="cp-stage">
          <video class="cp-video" playsinline webkit-playsinline x-webkit-airplay="allow" preload="metadata" crossorigin="anonymous"></video>

          <div class="cp-gradient-top" aria-hidden="true"></div>
          <div class="cp-gradient-bottom" aria-hidden="true"></div>

          <div class="cp-spinner" aria-hidden="true">
            <div class="cp-spinner-ring"></div>
          </div>

          <div class="cp-center-feedback" aria-hidden="true"></div>
          <div class="cp-ripple cp-ripple-left" aria-hidden="true"></div>
          <div class="cp-ripple cp-ripple-right" aria-hidden="true"></div>
          <div class="cp-toast" role="status" aria-live="polite"></div>

          <div class="cp-error-overlay" hidden>
            <div class="cp-error-card">
              <p class="cp-error-msg"></p>
              <button type="button" class="cp-btn-primary cp-error-retry">
                ${h.retry}
                <span>Tekrar Dene</span>
              </button>
            </div>
          </div>

          <div class="cp-autonext-overlay" hidden>
            <div class="cp-autonext-card">
              <div class="cp-autonext-label">Sonraki bölüm başlıyor… <span class="cp-autonext-count">5</span> sn</div>
              <div class="cp-autonext-title"></div>
              <div class="cp-autonext-bar"><div class="cp-autonext-bar-fill"></div></div>
              <div class="cp-autonext-actions">
                <button type="button" class="cp-btn-primary cp-autonext-now">Şimdi İzle</button>
                <button type="button" class="cp-btn-ghost cp-autonext-cancel">İptal</button>
              </div>
            </div>
          </div>

          <div class="cp-lock-overlay" hidden>
            <button type="button" class="cp-unlock-btn" aria-label="Ekran kilidini aç">
              ${h.unlock}
              <span>Kilidi Aç</span>
            </button>
          </div>
        </div>

        <div class="cp-topbar">
          <div class="cp-title-wrap">
            <div class="cp-ep-title"></div>
            <div class="cp-ep-subtitle" hidden></div>
          </div>
          <div class="cp-top-actions">
            <button type="button" class="cp-pill-btn cp-native-fs-btn" title="iOS Yerel Tam Ekran" aria-label="iOS Yerel Tam Ekran" hidden>
              iOS Tam Ekran
            </button>
            <button type="button" class="cp-icon-btn cp-lock-btn" title="Ekran Kilidi (Dokunmaları kilitle)" aria-label="Ekran Kilidi">
              ${h.lock}
            </button>
            <button type="button" class="cp-icon-btn cp-drawer-btn" title="Bölümler" aria-label="Bölüm Listesi">
              ${h.episodes}
              <span class="cp-btn-label">Bölümler</span>
            </button>
          </div>
        </div>

        <div class="cp-controls">
          <div class="cp-timeline-wrap">
            <div class="cp-preview" hidden>
              <div class="cp-preview-img" hidden></div>
              <div class="cp-preview-time">0:00</div>
            </div>
            <div class="cp-timeline" role="slider" aria-label="Video zaman çizelgesi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
              <div class="cp-track">
                <div class="cp-buffered"></div>
                <div class="cp-played"></div>
                <div class="cp-thumb"></div>
              </div>
            </div>
          </div>

          <div class="cp-controls-row">
            <div class="cp-controls-left">
              <button type="button" class="cp-icon-btn cp-play-btn" title="Oynat / Duraklat (Space)" aria-label="Oynat">
                ${h.play}
              </button>
              <button type="button" class="cp-icon-btn cp-prev-btn" title="Önceki Bölüm" aria-label="Önceki Bölüm">
                ${h.prevEp}
              </button>
              <button type="button" class="cp-icon-btn cp-back10-btn" title="10 saniye geri (J / ←)" aria-label="10 saniye geri">
                ${h.back10}
              </button>
              <button type="button" class="cp-icon-btn cp-fwd10-btn" title="10 saniye ileri (L / →)" aria-label="10 saniye ileri">
                ${h.forward10}
              </button>
              <button type="button" class="cp-icon-btn cp-next-btn" title="Sonraki Bölüm (N)" aria-label="Sonraki Bölüm">
                ${h.nextEp}
              </button>

              <div class="cp-volume-group">
                <button type="button" class="cp-icon-btn cp-mute-btn" title="Sesi Kapat / Aç (M)" aria-label="Sesi Kapat">
                  ${h.volHigh}
                </button>
                <input type="range" class="cp-volume-slider" min="0" max="1" step="0.02" value="0.9" aria-label="Ses seviyesi" />
              </div>

              <span class="cp-time-display">0:00 / 0:00</span>
            </div>

            <div class="cp-controls-right">
              <div class="cp-menu-anchor">
                <button type="button" class="cp-pill-btn cp-speed-btn" title="Oynatma Hızı" aria-label="Oynatma Hızı" aria-haspopup="menu" aria-expanded="false">
                  1x
                </button>
                <div class="cp-popover cp-speed-menu" role="menu" hidden></div>
              </div>

              <div class="cp-menu-anchor">
                <button type="button" class="cp-pill-btn cp-quality-btn" title="Görüntü Kalitesi" aria-label="Görüntü Kalitesi" aria-haspopup="menu" aria-expanded="false">
                  HD
                </button>
                <div class="cp-popover cp-quality-menu" role="menu" hidden></div>
              </div>

              <button type="button" class="cp-icon-btn cp-eye-btn" title="Göz Koruma / Gece Filtresi" aria-label="Göz Koruma Modu" aria-pressed="false">
                ${h.eyeComfort}
              </button>

              <button type="button" class="cp-icon-btn cp-pip-btn" title="Küçük Pencere (P)" aria-label="Resim İçinde Resim">
                ${h.pip}
              </button>

              <button type="button" class="cp-icon-btn cp-theater-btn" title="Sinema Modu (C)" aria-label="Sinema Modu" aria-pressed="false">
                ${h.theater}
              </button>

              <button type="button" class="cp-icon-btn cp-fs-btn" title="Tam Ekran (F)" aria-label="Tam Ekran">
                ${h.fullscreen}
              </button>
            </div>
          </div>
        </div>

        <div class="cp-drawer-backdrop" hidden></div>
        <aside class="cp-drawer" aria-label="Bölümler" aria-hidden="true">
          <div class="cp-drawer-header">
            <span class="cp-drawer-title">Bölümler</span>
            <button type="button" class="cp-icon-btn cp-drawer-close" aria-label="Bölüm listesini kapat">
              ${h.close}
            </button>
          </div>
          <div class="cp-drawer-list"></div>
        </aside>
      </div>
    `;const e=n=>this.container.querySelector(n);this.root=e(".cp-root"),this.video=e(".cp-video"),this.stageEl=e(".cp-stage"),this.spinnerEl=e(".cp-spinner"),this.centerFeedbackEl=e(".cp-center-feedback"),this.rippleLeftEl=e(".cp-ripple-left"),this.rippleRightEl=e(".cp-ripple-right"),this.toastEl=e(".cp-toast"),this.errorOverlayEl=e(".cp-error-overlay"),this.errorMsgEl=e(".cp-error-msg"),this.errorRetryBtn=e(".cp-error-retry"),this.lockOverlayEl=e(".cp-lock-overlay"),this.unlockBtn=e(".cp-unlock-btn"),this.autoNextEl=e(".cp-autonext-overlay"),this.autoNextTitleEl=e(".cp-autonext-title"),this.autoNextCountEl=e(".cp-autonext-count"),this.autoNextBarFillEl=e(".cp-autonext-bar-fill"),this.autoNextNowBtn=e(".cp-autonext-now"),this.autoNextCancelBtn=e(".cp-autonext-cancel"),this.topTitleEl=e(".cp-ep-title"),this.topSubtitleEl=e(".cp-ep-subtitle"),this.nativeFsBtn=e(".cp-native-fs-btn"),this.lockBtn=e(".cp-lock-btn"),this.drawerToggleBtn=e(".cp-drawer-btn"),this.timelineEl=e(".cp-timeline"),this.bufferedEl=e(".cp-buffered"),this.playedEl=e(".cp-played"),this.thumbEl=e(".cp-thumb"),this.previewEl=e(".cp-preview"),this.previewImgEl=e(".cp-preview-img"),this.previewTimeEl=e(".cp-preview-time"),this.playPauseBtn=e(".cp-play-btn"),this.prevBtn=e(".cp-prev-btn"),this.back10Btn=e(".cp-back10-btn"),this.forward10Btn=e(".cp-fwd10-btn"),this.nextBtn=e(".cp-next-btn"),this.muteBtn=e(".cp-mute-btn"),this.volumeSlider=e(".cp-volume-slider"),this.timeDisplayEl=e(".cp-time-display"),this.speedBtn=e(".cp-speed-btn"),this.speedMenuEl=e(".cp-speed-menu"),this.qualityBtn=e(".cp-quality-btn"),this.qualityMenuEl=e(".cp-quality-menu"),this.eyeComfortBtn=e(".cp-eye-btn"),this.pipBtn=e(".cp-pip-btn"),this.theaterBtn=e(".cp-theater-btn"),this.fullscreenBtn=e(".cp-fs-btn"),this.drawerBackdropEl=e(".cp-drawer-backdrop"),this.drawerEl=e(".cp-drawer"),this.drawerListEl=e(".cp-drawer-list"),this.drawerCloseBtn=e(".cp-drawer-close"),this.controlsEl=e(".cp-controls"),this.video.playsInline=!0,this.video.setAttribute("playsinline",""),this.video.setAttribute("webkit-playsinline",""),this.video.setAttribute("x-webkit-airplay","allow"),!!!(this.root.requestFullscreen||this.root.webkitRequestFullscreen)&&typeof this.video.webkitEnterFullscreen=="function"&&(this.nativeFsBtn.hidden=!1);const i=typeof document.pictureInPictureEnabled=="boolean"&&document.pictureInPictureEnabled&&typeof this.video.requestPictureInPicture=="function",s=typeof this.video.webkitSupportsPresentationMode=="function"&&this.video.webkitSupportsPresentationMode("picture-in-picture");!i&&!s&&(this.pipBtn.hidden=!0),this.renderSpeedMenu()}applyInitialPreferences(){this.video.volume=this.savedVolume,this.video.muted=this.savedMuted,this.video.playbackRate=this.playbackRate,this.updateVolumeUI(),this.updateEyeComfortUI(),this.speedBtn.textContent=`${this.playbackRate}x`}bindEvents(){this.video.addEventListener("play",()=>{this.cancelAutoNext(),this.updatePlayPauseUI(),this.scheduleControlsHide()}),this.video.addEventListener("pause",()=>{this.updatePlayPauseUI(),this.showControls(),this.reportProgress(!0)}),this.video.addEventListener("waiting",()=>this.setLoading(!0)),this.video.addEventListener("canplay",()=>this.setLoading(!1)),this.video.addEventListener("playing",()=>{this.setLoading(!1),this.hideError()}),this.video.addEventListener("loadedmetadata",()=>{if(this.video.playbackRate=this.playbackRate,this.pendingStartTime>0&&Number.isFinite(this.video.duration)){const e=Math.min(this.pendingStartTime,Math.max(0,this.video.duration-2));e>0&&Math.abs(this.video.currentTime-e)>1.5&&(this.video.currentTime=e),this.pendingStartTime=0}this.updateTimeUI(this.video.currentTime,this.getEffectiveDuration())}),this.video.addEventListener("timeupdate",()=>{this.isScrubbing||this.updateTimeUI(this.video.currentTime,this.getEffectiveDuration()),this.reportProgress(!1)}),this.video.addEventListener("seeked",()=>{this.updateTimeUI(this.video.currentTime,this.getEffectiveDuration()),this.reportProgress(!0)}),this.video.addEventListener("progress",()=>this.updateBufferedUI()),this.video.addEventListener("volumechange",()=>this.updateVolumeUI()),this.video.addEventListener("ended",()=>this.handleEpisodeEnded()),this.video.addEventListener("error",()=>{var e;!this.hls&&((e=this.currentEpisode)!=null&&e.streamUrl)&&(this.setLoading(!1),this.showError("Video yüklenirken bir hata oluştu. Bağlantını kontrol edip tekrar dene.",!0))}),this.stageEl.addEventListener("pointerup",e=>{if(this.isLocked)return;const t=e.target;if(t.closest(".cp-error-overlay")||t.closest(".cp-autonext-overlay")||t.closest(".cp-lock-overlay"))return;if(this.openMenu){this.closeMenus();return}if(this.isDrawerOpen){this.setDrawerOpen(!1);return}const i=this.stageEl.getBoundingClientRect(),s=(e.clientX-i.left)/Math.max(1,i.width),n=s<.34?"left":s>.66?"right":"center";if(e.pointerType==="touch"){const o=Date.now();if(n!=="center"&&this.lastTapZone===n&&o-this.lastTapTime<340){this.clearTimer(this.singleTapTimer),this.lastTapTime=o;const l=n==="left"?-10:10;this.accumulatedSeek=Math.sign(this.accumulatedSeek)===Math.sign(l)?this.accumulatedSeek+l:l,this.seekBy(l,!1),this.showRipple(n,this.accumulatedSeek)}else this.lastTapTime=o,this.lastTapZone=n,this.accumulatedSeek=0,this.clearTimer(this.singleTapTimer),this.singleTapTimer=window.setTimeout(()=>{this.root.classList.contains("cp-controls-hidden")?this.showControls():this.video.paused?this.togglePlayPause(!0):this.hideControls()},260)}else e.button===0&&this.togglePlayPause(!0)}),this.root.addEventListener("mousemove",()=>{this.isLocked||this.showControls()}),this.root.addEventListener("mouseleave",()=>{this.isHoveringControls=!1,!this.video.paused&&!this.openMenu&&!this.isDrawerOpen&&!this.isScrubbing&&this.scheduleControlsHide(800)}),this.controlsEl.addEventListener("mouseenter",()=>{this.isHoveringControls=!0,this.clearTimer(this.controlsHideTimer)}),this.controlsEl.addEventListener("mouseleave",()=>{this.isHoveringControls=!1,this.scheduleControlsHide()}),this.playPauseBtn.addEventListener("click",()=>this.togglePlayPause(!1)),this.back10Btn.addEventListener("click",()=>{this.seekBy(-10,!0),this.showRipple("left",-10)}),this.forward10Btn.addEventListener("click",()=>{this.seekBy(10,!0),this.showRipple("right",10)}),this.prevBtn.addEventListener("click",()=>this.goToAdjacentEpisode(-1)),this.nextBtn.addEventListener("click",()=>this.goToAdjacentEpisode(1)),this.muteBtn.addEventListener("click",()=>this.toggleMute()),this.volumeSlider.addEventListener("input",()=>{const e=Number(this.volumeSlider.value);this.setVolume(e)}),this.speedBtn.addEventListener("click",e=>{e.stopPropagation(),this.toggleMenu("speed")}),this.qualityBtn.addEventListener("click",e=>{e.stopPropagation(),this.toggleMenu("quality")}),this.eyeComfortBtn.addEventListener("click",()=>this.toggleEyeComfort()),this.pipBtn.addEventListener("click",()=>void this.togglePiP()),this.theaterBtn.addEventListener("click",()=>this.toggleTheater()),this.fullscreenBtn.addEventListener("click",()=>void this.toggleFullscreen()),this.nativeFsBtn.addEventListener("click",()=>{if(typeof this.video.webkitEnterFullscreen=="function")try{this.isImmersiveFs&&this.setImmersiveFullscreen(!1),this.video.webkitEnterFullscreen()}catch{this.showToast("iOS yerel tam ekran şu an açılamadı")}}),this.lockBtn.addEventListener("click",()=>this.setLocked(!0)),this.lockOverlayEl.addEventListener("click",e=>{e.target===this.lockOverlayEl&&this.revealUnlockButton()}),this.unlockBtn.addEventListener("click",e=>{e.stopPropagation(),this.setLocked(!1)}),this.drawerToggleBtn.addEventListener("click",()=>this.setDrawerOpen(!this.isDrawerOpen)),this.drawerCloseBtn.addEventListener("click",()=>this.setDrawerOpen(!1)),this.drawerBackdropEl.addEventListener("click",()=>this.setDrawerOpen(!1)),this.errorRetryBtn.addEventListener("click",()=>{if(this.currentEpisode){const e=this.video.currentTime>0?this.video.currentTime:this.pendingStartTime;this.loadEpisode(this.currentEpisode,e,this.allEpisodes)}}),this.autoNextNowBtn.addEventListener("click",()=>{const e=this.getAdjacentEpisode(1);this.cancelAutoNext(),e&&this.callbacks.onSelectEpisode(e.id)}),this.autoNextCancelBtn.addEventListener("click",()=>this.cancelAutoNext()),this.timelineEl.addEventListener("pointerdown",e=>{this.isLocked||(e.preventDefault(),this.isScrubbing=!0,this.timelineEl.setPointerCapture(e.pointerId),this.root.classList.add("cp-scrubbing"),this.scrubToClientX(e.clientX,!0))}),this.timelineEl.addEventListener("pointermove",e=>{this.isScrubbing?this.scrubToClientX(e.clientX,!0):e.pointerType!=="touch"&&this.updatePreviewAtClientX(e.clientX)}),this.timelineEl.addEventListener("pointerup",e=>{this.isScrubbing&&(this.isScrubbing=!1,this.root.classList.remove("cp-scrubbing"),this.timelineEl.hasPointerCapture(e.pointerId)&&this.timelineEl.releasePointerCapture(e.pointerId),this.scrubToClientX(e.clientX,!0),this.previewEl.hidden=!0,this.scheduleControlsHide())}),this.timelineEl.addEventListener("pointerleave",()=>{this.isScrubbing||(this.previewEl.hidden=!0)}),document.addEventListener("keydown",this.handleKeyDownBound),document.addEventListener("fullscreenchange",this.handleFullscreenChangeBound),document.addEventListener("webkitfullscreenchange",this.handleFullscreenChangeBound),document.addEventListener("click",this.handleDocumentClickBound)}attachHls(e){const t=new k({enableWorker:!0,lowLatencyMode:!1,backBufferLength:90,maxBufferLength:30,startPosition:this.pendingStartTime>0?this.pendingStartTime:-1});this.hls=t,t.loadSource(e),t.attachMedia(this.video),t.on(k.Events.MANIFEST_PARSED,(i,s)=>{if(!this.isDestroyed){if(this.renderQualityMenu(s.levels.map((n,o)=>({index:o,height:n.height,bitrate:n.bitrate}))),this.video.playbackRate=this.playbackRate,this.pendingStartTime>0&&Number.isFinite(this.video.duration)){const n=Math.min(this.pendingStartTime,Math.max(0,this.video.duration-2));n>0&&Math.abs(this.video.currentTime-n)>1.5&&(this.video.currentTime=n),this.pendingStartTime=0}this.video.play().catch(()=>{this.setLoading(!1),this.showControls()})}}),t.on(k.Events.LEVEL_SWITCHED,(i,s)=>{if(!this.hls)return;const n=this.hls.levels[s.level];n&&n.height>0&&this.hls.autoLevelEnabled&&(this.qualityBtn.textContent=`Oto (${n.height}p)`)}),t.on(k.Events.ERROR,(i,s)=>{!s.fatal||this.isDestroyed||(s.type===k.ErrorTypes.NETWORK_ERROR&&this.networkRecoverAttempts<3?(this.networkRecoverAttempts+=1,this.showToast(`Bağlantı yenileniyor… (${this.networkRecoverAttempts}/3)`),window.setTimeout(()=>{this.hls===t&&!this.isDestroyed&&t.startLoad()},1e3*this.networkRecoverAttempts)):s.type===k.ErrorTypes.MEDIA_ERROR&&this.mediaRecoverAttempts<2?(this.mediaRecoverAttempts+=1,this.mediaRecoverAttempts===2&&t.swapAudioCodec(),t.recoverMediaError()):(this.setLoading(!1),this.destroyHls(),this.showError("Video akışı yüklenemedi. İnternet bağlantını kontrol edip tekrar deneyebilirsin.",!0)))})}attachDirectSource(e){this.video.src=e,this.video.load(),this.video.play().catch(()=>{this.setLoading(!1),this.showControls()})}destroyHls(){this.hls&&(this.hls.destroy(),this.hls=null)}togglePlayPause(e){var t;(t=this.currentEpisode)!=null&&t.streamUrl&&(this.video.paused||this.video.ended?(this.video.play().catch(()=>{this.showToast("Oynatmak için tekrar dokun")}),e&&this.showCenterFeedback(h.play)):(this.video.pause(),e&&this.showCenterFeedback(h.pause)))}seekBy(e,t){const i=this.getEffectiveDuration();if(!Number.isFinite(i)||i<=0)return;const s=Math.min(i,Math.max(0,this.video.currentTime+e));this.video.currentTime=s,this.updateTimeUI(s,i),this.showControls(),t&&this.showToast(e>0?`+${e} sn`:`${e} sn`)}scrubToClientX(e,t){const i=this.timelineEl.getBoundingClientRect(),s=Math.min(1,Math.max(0,(e-i.left)/Math.max(1,i.width))),n=this.getEffectiveDuration();if(!Number.isFinite(n)||n<=0)return;const o=s*n;this.updateTimeUI(o,n),this.updatePreviewAtRatio(s,o,i.width),t&&(this.video.currentTime=o)}updatePreviewAtClientX(e){const t=this.getEffectiveDuration();if(!Number.isFinite(t)||t<=0){this.previewEl.hidden=!0;return}const i=this.timelineEl.getBoundingClientRect(),s=Math.min(1,Math.max(0,(e-i.left)/Math.max(1,i.width)));this.updatePreviewAtRatio(s,s*t,i.width)}updatePreviewAtRatio(e,t,i){this.previewTimeEl.textContent=C(t);const s=we(this.thumbnails,t);s?(this.previewImgEl.hidden=!1,this.previewImgEl.style.backgroundImage=`url("${s.url}")`,s.x!==void 0&&s.y!==void 0&&s.w!==void 0&&s.h!==void 0?(this.previewImgEl.style.width=`${s.w}px`,this.previewImgEl.style.height=`${s.h}px`,this.previewImgEl.style.backgroundPosition=`-${s.x}px -${s.y}px`,this.previewImgEl.style.backgroundSize="auto"):(this.previewImgEl.style.width="160px",this.previewImgEl.style.height="90px",this.previewImgEl.style.backgroundPosition="center",this.previewImgEl.style.backgroundSize="cover")):this.previewImgEl.hidden=!0,this.previewEl.hidden=!1;const o=(this.previewEl.offsetWidth||(s?164:64))/2,l=e*i,u=Math.min(Math.max(o,l),Math.max(o,i-o));this.previewEl.style.left=`${u}px`}setVolume(e){const t=Math.min(1,Math.max(0,e));this.video.volume=t,this.video.muted=t===0,this.savedVolume=t>0?t:this.savedVolume,this.savedMuted=this.video.muted,$(w.volume,String(this.savedVolume)),$(w.muted,String(this.savedMuted)),this.updateVolumeUI()}toggleMute(){this.video.muted||this.video.volume===0?(this.video.muted=!1,this.video.volume===0&&(this.video.volume=this.savedVolume>0?this.savedVolume:.8),this.savedMuted=!1,this.showToast(`Ses: %${Math.round(this.video.volume*100)}`)):(this.video.muted=!0,this.savedMuted=!0,this.showToast("Sessiz")),$(w.muted,String(this.savedMuted)),this.updateVolumeUI()}toggleEyeComfort(){this.eyeComfort=!this.eyeComfort,$(w.eyeComfort,String(this.eyeComfort)),this.updateEyeComfortUI(),this.showToast(this.eyeComfort?"Göz Koruma Modu Açık (Gece Filtresi)":"Göz Koruma Modu Kapalı")}updateEyeComfortUI(){this.video.classList.toggle("cp-eye-comfort",this.eyeComfort),this.eyeComfortBtn.classList.toggle("cp-active",this.eyeComfort),this.eyeComfortBtn.setAttribute("aria-pressed",String(this.eyeComfort))}async togglePiP(){try{if(typeof this.video.webkitSupportsPresentationMode=="function"&&this.video.webkitSupportsPresentationMode("picture-in-picture")&&typeof this.video.webkitSetPresentationMode=="function"){const e=this.video.webkitPresentationMode==="picture-in-picture"?"inline":"picture-in-picture";this.video.webkitSetPresentationMode(e);return}if(!document.pictureInPictureEnabled)return;document.pictureInPictureElement?await document.exitPictureInPicture():await this.video.requestPictureInPicture()}catch{this.showToast("Küçük pencere şu an açılamadı")}}toggleTheater(){var e,t;this.isTheater=!this.isTheater,this.root.classList.toggle("cp-theater",this.isTheater),this.theaterBtn.classList.toggle("cp-active",this.isTheater),this.theaterBtn.setAttribute("aria-pressed",String(this.isTheater)),this.theaterBtn.innerHTML=this.isTheater?h.theaterExit:h.theater,this.theaterBtn.title=this.isTheater?"Normal Görünüm (C)":"Sinema Modu (C)",(t=(e=this.callbacks).onToggleTheater)==null||t.call(e,this.isTheater)}async toggleFullscreen(){var t;if(this.isImmersiveFs){this.setImmersiveFullscreen(!1);return}if(!!(document.fullscreenElement||document.webkitFullscreenElement)){try{document.exitFullscreen?await document.exitFullscreen():(t=document.webkitExitFullscreen)==null||t.call(document)}catch{}return}if(this.root.requestFullscreen)try{await this.root.requestFullscreen();return}catch{this.setImmersiveFullscreen(!0);return}if(this.root.webkitRequestFullscreen)try{await this.root.webkitRequestFullscreen();return}catch{this.setImmersiveFullscreen(!0);return}this.setImmersiveFullscreen(!0)}setImmersiveFullscreen(e){this.isImmersiveFs=e,this.root.classList.toggle("cp-ios-fullscreen",e),this.root.classList.toggle("cp-fullscreen",e),document.body.classList.toggle("cp-body-locked",e),this.fullscreenBtn.innerHTML=e?h.fullscreenExit:h.fullscreen,this.fullscreenBtn.title=e?"Tam Ekrandan Çık (F)":"Tam Ekran (F)"}handleFullscreenChange(){const e=!!(this.isImmersiveFs||document.fullscreenElement||document.webkitFullscreenElement);this.root.classList.toggle("cp-fullscreen",e),this.fullscreenBtn.innerHTML=e?h.fullscreenExit:h.fullscreen,this.fullscreenBtn.title=e?"Tam Ekrandan Çık (F)":"Tam Ekran (F)"}setLocked(e){this.isLocked=e,this.root.classList.toggle("cp-locked",e),this.lockOverlayEl.hidden=!e,e?(this.closeMenus(),this.setDrawerOpen(!1),this.revealUnlockButton(),this.showToast("Ekran kilitlendi")):(this.clearTimer(this.unlockFadeTimer),this.showControls(),this.showToast("Ekran kilidi açıldı"))}revealUnlockButton(){this.unlockBtn.classList.remove("cp-unlock-dim"),this.clearTimer(this.unlockFadeTimer),this.unlockFadeTimer=window.setTimeout(()=>{this.isLocked&&this.unlockBtn.classList.add("cp-unlock-dim")},2600)}setDrawerOpen(e){if(this.isDrawerOpen=e,this.root.classList.toggle("cp-drawer-open",e),this.drawerBackdropEl.hidden=!e,this.drawerEl.setAttribute("aria-hidden",String(!e)),e){this.closeMenus(),this.clearTimer(this.controlsHideTimer),this.root.classList.remove("cp-controls-hidden");const t=this.drawerListEl.querySelector(".cp-drawer-item.cp-active");t==null||t.scrollIntoView({block:"nearest"})}else this.scheduleControlsHide()}renderEpisodeDrawer(){if(this.allEpisodes.length===0){this.drawerListEl.innerHTML='<div class="cp-drawer-empty">Bölüm bulunamadı.</div>';return}this.drawerListEl.innerHTML=this.allEpisodes.map(e=>{var s;const t=e.id===((s=this.currentEpisode)==null?void 0:s.id),i=String(e.episode).padStart(2,"0");return`
          <button type="button" class="cp-drawer-item${t?" cp-active":""}" data-ep-id="${F(e.id)}">
            <span class="cp-drawer-num">${i}</span>
            <span class="cp-drawer-info">
              <span class="cp-drawer-ep-title">${F(e.title)}</span>
              <span class="cp-drawer-ep-meta">${C(e.duration)} · ${F(e.quality)}</span>
            </span>
            ${t?'<span class="cp-drawer-badge">Oynatılıyor</span>':""}
          </button>
        `}).join(""),this.drawerListEl.querySelectorAll(".cp-drawer-item").forEach(e=>{e.addEventListener("click",()=>{var i;const t=e.dataset.epId;t&&t!==((i=this.currentEpisode)==null?void 0:i.id)?(this.setDrawerOpen(!1),this.callbacks.onSelectEpisode(t)):this.setDrawerOpen(!1)})})}renderSpeedMenu(){this.speedMenuEl.innerHTML=G.map(e=>{const t=e===this.playbackRate,i=e===1?"1x (Normal)":`${e}x`;return`
        <button type="button" class="cp-menu-item${t?" cp-active":""}" role="menuitemradio" aria-checked="${t}" data-speed="${e}">
          <span>${i}</span>
          ${t?h.check:""}
        </button>
      `}).join(""),this.speedMenuEl.querySelectorAll(".cp-menu-item").forEach(e=>{e.addEventListener("click",t=>{t.stopPropagation();const i=Number(e.dataset.speed);Number.isFinite(i)&&(this.playbackRate=i,this.video.playbackRate=i,this.speedBtn.textContent=`${i}x`,$(w.speed,String(i)),this.renderSpeedMenu(),this.closeMenus(),this.showToast(`Oynatma Hızı: ${i}x`))})})}renderQualityMenu(e){var l,u;if(!this.hls||e.length<=1){const d=((l=this.currentEpisode)==null?void 0:l.quality)||"HD";this.qualityBtn.textContent=d,this.qualityMenuEl.innerHTML=`
        <div class="cp-menu-header">Yayın Kalitesi</div>
        <button type="button" class="cp-menu-item cp-active" role="menuitemradio" aria-checked="true">
          <span>${F(d)}</span>
          ${h.check}
        </button>
      `,(u=this.qualityMenuEl.querySelector("button"))==null||u.addEventListener("click",p=>{p.stopPropagation(),this.closeMenus()});return}const t=this.hls.currentLevel,i=this.hls.autoLevelEnabled,s=new Map;for(const d of e){const p=d.height||d.index,v=s.get(p);(!v||d.bitrate>v.bitrate)&&s.set(p,d)}const n=Array.from(s.values()).sort((d,p)=>p.height-d.height),o=['<div class="cp-menu-header">Görüntü Kalitesi</div>',`<button type="button" class="cp-menu-item${i?" cp-active":""}" role="menuitemradio" aria-checked="${i}" data-level="-1">
        <span>Otomatik</span>
        ${i?h.check:""}
      </button>`,...n.map(d=>{const p=!i&&t===d.index,v=d.height>0?`${d.height}p${d.height>=720?" HD":""}`:`${Math.round(d.bitrate/1e3)} kbps`;return`
          <button type="button" class="cp-menu-item${p?" cp-active":""}" role="menuitemradio" aria-checked="${p}" data-level="${d.index}">
            <span>${v}</span>
            ${p?h.check:""}
          </button>
        `})].join("");this.qualityMenuEl.innerHTML=o,this.qualityMenuEl.querySelectorAll(".cp-menu-item").forEach(d=>{d.addEventListener("click",p=>{var y;if(p.stopPropagation(),!this.hls)return;const v=Number(d.dataset.level);if(this.hls.currentLevel=v,v===-1)this.qualityBtn.textContent="Oto",this.showToast("Kalite: Otomatik");else{const f=this.hls.levels[v],b=f!=null&&f.height?`${f.height}p`:((y=this.currentEpisode)==null?void 0:y.quality)||"HD";this.qualityBtn.textContent=b,this.showToast(`Kalite: ${b}`)}this.renderQualityMenu(this.hls.levels.map((f,b)=>({index:b,height:f.height,bitrate:f.bitrate}))),this.closeMenus()})})}toggleMenu(e){if(this.openMenu===e){this.closeMenus();return}this.openMenu=e,this.speedMenuEl.hidden=e!=="speed",this.qualityMenuEl.hidden=e!=="quality",this.speedBtn.setAttribute("aria-expanded",String(e==="speed")),this.qualityBtn.setAttribute("aria-expanded",String(e==="quality")),this.clearTimer(this.controlsHideTimer),this.root.classList.remove("cp-controls-hidden")}closeMenus(){this.openMenu=null,this.speedMenuEl.hidden=!0,this.qualityMenuEl.hidden=!0,this.speedBtn.setAttribute("aria-expanded","false"),this.qualityBtn.setAttribute("aria-expanded","false")}handleDocumentClick(e){if(!this.openMenu)return;const t=e.target;!this.speedMenuEl.contains(t)&&!this.qualityMenuEl.contains(t)&&this.closeMenus()}handleEpisodeEnded(){if(!this.currentEpisode)return;this.reportProgress(!0),this.callbacks.onEpisodeEnd(this.currentEpisode.id),this.showControls();const e=this.getAdjacentEpisode(1);e&&this.startAutoNext(e)}startAutoNext(e){this.cancelAutoNext(),this.autoNextSecondsLeft=5,this.autoNextTitleEl.textContent=`${e.season}. Sezon ${e.episode}. Bölüm — ${e.title}`,this.autoNextCountEl.textContent=String(this.autoNextSecondsLeft),this.autoNextBarFillEl.style.transition="none",this.autoNextBarFillEl.style.width="100%",this.autoNextEl.hidden=!1,window.requestAnimationFrame(()=>{this.autoNextEl.hidden||(this.autoNextBarFillEl.style.transition="width 5s linear",this.autoNextBarFillEl.style.width="0%")}),this.autoNextInterval=window.setInterval(()=>{this.autoNextSecondsLeft-=1,this.autoNextSecondsLeft<=0?(this.cancelAutoNext(),this.callbacks.onSelectEpisode(e.id)):this.autoNextCountEl.textContent=String(this.autoNextSecondsLeft)},1e3)}cancelAutoNext(){this.autoNextInterval!==null&&(window.clearInterval(this.autoNextInterval),this.autoNextInterval=null),this.autoNextEl.hidden=!0}getAdjacentEpisode(e){if(!this.currentEpisode||this.allEpisodes.length===0)return null;const t=this.allEpisodes.findIndex(i=>{var s;return i.id===((s=this.currentEpisode)==null?void 0:s.id)});return t===-1?null:this.allEpisodes[t+e]??null}goToAdjacentEpisode(e){const t=this.getAdjacentEpisode(e);t&&this.callbacks.onSelectEpisode(t.id)}updatePrevNextState(){this.prevBtn.disabled=!this.getAdjacentEpisode(-1),this.nextBtn.disabled=!this.getAdjacentEpisode(1)}handleKeyDown(e){if(this.isDestroyed||e.ctrlKey||e.metaKey||e.altKey)return;const t=e.target;if(t&&(t.tagName==="INPUT"||t.tagName==="TEXTAREA"||t.tagName==="SELECT"||t.isContentEditable))return;if(e.key==="Escape"){this.isDrawerOpen?(e.preventDefault(),this.setDrawerOpen(!1)):this.openMenu?(e.preventDefault(),this.closeMenus()):this.isImmersiveFs&&(e.preventDefault(),this.setImmersiveFullscreen(!1));return}if(this.isLocked)return;const i=e.key.toLowerCase();if(e.code==="Space"||i==="k")e.preventDefault(),this.togglePlayPause(!0);else if(e.key==="ArrowLeft"||i==="j")e.preventDefault(),this.seekBy(-10,!0),this.showRipple("left",-10);else if(e.key==="ArrowRight"||i==="l")e.preventDefault(),this.seekBy(10,!0),this.showRipple("right",10);else if(e.key==="ArrowUp"){e.preventDefault();const s=Math.min(1,(this.video.muted?0:this.video.volume)+.1);this.setVolume(s),this.showToast(`Ses: %${Math.round(s*100)}`)}else if(e.key==="ArrowDown"){e.preventDefault();const s=Math.max(0,this.video.volume-.1);this.setVolume(s),this.showToast(s===0?"Sessiz":`Ses: %${Math.round(s*100)}`)}else if(i==="m")e.preventDefault(),this.toggleMute();else if(i==="f")e.preventDefault(),this.toggleFullscreen();else if(i==="p")e.preventDefault(),this.togglePiP();else if(i==="c")e.preventDefault(),this.toggleTheater();else if(i==="n"){const s=this.getAdjacentEpisode(1);s&&(e.preventDefault(),this.callbacks.onSelectEpisode(s.id))}else if(/^[0-9]$/.test(i)){const s=this.getEffectiveDuration();if(Number.isFinite(s)&&s>0){e.preventDefault();const n=Number(i)*10,o=n/100*s;this.video.currentTime=o,this.updateTimeUI(o,s),this.showToast(`%${n} — ${C(o)}`)}}}getEffectiveDuration(){var e;return Number.isFinite(this.video.duration)&&this.video.duration>0?this.video.duration:((e=this.currentEpisode)==null?void 0:e.duration)??0}reportProgress(e){if(!this.currentEpisode)return;const t=this.getEffectiveDuration();if(!Number.isFinite(t)||t<=0)return;const i=this.video.currentTime;!e&&Math.abs(i-this.lastReportedTime)<1||(this.lastReportedTime=i,this.callbacks.onTimeUpdate(this.currentEpisode.id,i,t))}updatePlayPauseUI(){const e=!this.video.paused&&!this.video.ended;this.playPauseBtn.innerHTML=e?h.pause:h.play,this.playPauseBtn.setAttribute("aria-label",e?"Duraklat":"Oynat"),this.root.classList.toggle("cp-playing",e)}updateVolumeUI(){const e=this.video.muted||this.video.volume===0,t=e?0:this.video.volume;this.volumeSlider.value=String(t),this.volumeSlider.style.setProperty("--cp-vol-pct",`${Math.round(t*100)}%`),this.muteBtn.innerHTML=e?h.volMute:t<.5?h.volLow:h.volHigh,this.muteBtn.setAttribute("aria-label",e?"Sesi Aç":"Sesi Kapat")}updateTimeUI(e,t){const i=t>0?Math.min(100,Math.max(0,e/t*100)):0;this.playedEl.style.width=`${i}%`,this.thumbEl.style.left=`${i}%`,this.timelineEl.setAttribute("aria-valuenow",String(Math.round(i))),this.timeDisplayEl.textContent=`${C(e)} / ${C(t)}`}updateBufferedUI(){const e=this.getEffectiveDuration();if(!Number.isFinite(e)||e<=0||this.video.buffered.length===0){this.bufferedEl.style.width="0%";return}try{const t=this.video.buffered.end(this.video.buffered.length-1),i=Math.min(100,Math.max(0,t/e*100));this.bufferedEl.style.width=`${i}%`}catch{}}setLoading(e){this.root.classList.toggle("cp-loading",e)}showControls(){this.isLocked||(this.root.classList.remove("cp-controls-hidden"),this.scheduleControlsHide())}hideControls(){this.video.paused||this.isHoveringControls||this.openMenu||this.isDrawerOpen||this.isScrubbing||!this.errorOverlayEl.hidden||!this.autoNextEl.hidden||this.root.classList.add("cp-controls-hidden")}scheduleControlsHide(e=3e3){this.clearTimer(this.controlsHideTimer),!this.video.paused&&(this.controlsHideTimer=window.setTimeout(()=>{this.hideControls()},e))}showCenterFeedback(e){this.centerFeedbackEl.innerHTML=e,this.centerFeedbackEl.classList.remove("cp-animate"),this.centerFeedbackEl.offsetWidth,this.centerFeedbackEl.classList.add("cp-animate"),this.clearTimer(this.centerFeedbackTimer),this.centerFeedbackTimer=window.setTimeout(()=>{this.centerFeedbackEl.classList.remove("cp-animate")},520)}showRipple(e,t){const i=e==="left"?this.rippleLeftEl:this.rippleRightEl,s=e==="left"?`${t} sn`:`+${Math.abs(t)} sn`;i.innerHTML=`<span class="cp-ripple-badge">${e==="left"?h.back10:h.forward10}<span>${s}</span></span>`,i.classList.remove("cp-ripple-active"),i.offsetWidth,i.classList.add("cp-ripple-active"),e==="left"?(this.clearTimer(this.rippleLeftTimer),this.rippleLeftTimer=window.setTimeout(()=>{i.classList.remove("cp-ripple-active")},650)):(this.clearTimer(this.rippleRightTimer),this.rippleRightTimer=window.setTimeout(()=>{i.classList.remove("cp-ripple-active")},650))}showToast(e){this.toastEl.textContent=e,this.toastEl.classList.add("cp-toast-visible"),this.clearTimer(this.toastTimer),this.toastTimer=window.setTimeout(()=>{this.toastEl.classList.remove("cp-toast-visible")},1800)}showError(e,t){this.errorMsgEl.textContent=e,this.errorRetryBtn.hidden=!t,this.errorOverlayEl.hidden=!1}hideError(){this.errorOverlayEl.hidden=!0}clearTimer(e){e!==null&&window.clearTimeout(e)}}const te="deniz-yildizi-hd:watch-progress:v1",ie=.92;function A(){try{const r=window.localStorage.getItem(te);if(!r)return{};const e=JSON.parse(r);return!e||typeof e!="object"?{}:e}catch{return{}}}function z(r){try{window.localStorage.setItem(te,JSON.stringify(r))}catch{}}function ke(){return A()}function Te(r,e,t){const i=A(),s=i[r],n=Number.isFinite(t)&&t>0?t:(s==null?void 0:s.duration)??0,o=Number.isFinite(e)&&e>=0?e:0,l=n>0&&o/n>=ie,u={episodeId:r,currentTime:o,duration:n,watched:!!(s!=null&&s.watched||l),updatedAt:Date.now()};return i[r]=u,z(i),u}function xe(r,e){const t=A(),i=t[r],s=e&&Number.isFinite(e)&&e>0?e:(i==null?void 0:i.duration)??0,n={episodeId:r,currentTime:s,duration:s,watched:!0,updatedAt:Date.now()};return t[r]=n,z(t),n}function Le(r,e=0){const t=A(),i=t[r],s=!((i==null?void 0:i.watched)??!1),n=i!=null&&i.duration&&i.duration>0?i.duration:e;let o=(i==null?void 0:i.currentTime)??0;s&&n>0?o=n:!s&&n>0&&o/n>=ie&&(o=0);const l={episodeId:r,currentTime:o,duration:n,watched:s,updatedAt:Date.now()};return t[r]=l,z(t),l}function Me(r){const e=r??A();let t;for(const i of Object.values(e))(!t||i.updatedAt>t.updatedAt)&&(t=i);return t}function j(r,e=0){if(!r)return 0;if(r.watched)return 100;const t=r.duration>0?r.duration:e;return t<=0?0:Math.max(0,Math.min(100,Math.round(r.currentTime/t*100)))}function T(r){if(!Number.isFinite(r)||r<0)return"00:00";const e=Math.floor(r),t=Math.floor(e/3600),i=Math.floor(e%3600/60),s=e%60,n=String(i).padStart(2,"0"),o=String(s).padStart(2,"0");return t>0?`${t}:${n}:${o}`:`${n}:${o}`}function x(r){if(!Number.isFinite(r)||r<=0)return"—";const e=Math.round(r/60);if(e<60)return`${Math.max(1,e)} dk`;const t=Math.floor(e/60),i=e%60;return i>0?`${t} sa ${i} dk`:`${t} sa`}const Be={Check:he,ChevronLeft:ue,ChevronRight:pe,Play:me,RotateCcw:ve,Search:fe},c={episodes:[],progressMap:ke(),activeEpisodeId:null,filter:"all",searchQuery:"",isTheater:!1};let O=null,Q=-1,J=null;function m(r){return r.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function N(r){return String(r).padStart(2,"0")}function q(){be({icons:Be,attrs:{"stroke-width":"1.75"},nameAttr:"data-lucide"})}function B(r){if(r)return c.episodes.find(e=>e.id===r)}function U(){const r=Me(c.progressMap);if(r){const e=B(r.episodeId);if(e)return e}return c.episodes[0]}function Se(r){const e=c.progressMap[r.id];if(!e||e.watched)return 0;const t=e.duration>0?e.duration:r.duration;return t>0&&e.currentTime/t>=.92?0:e.currentTime>3?e.currentTime:0}function Ce(){const r=c.searchQuery.trim().toLocaleLowerCase("tr-TR");return c.episodes.filter(e=>{const t=c.progressMap[e.id],i=!!(t!=null&&t.watched);return c.filter==="watched"&&!i||c.filter==="unwatched"&&i?!1:r?`${e.episode}. bölüm ${e.title} ${e.subtitle??""}`.toLocaleLowerCase("tr-TR").includes(r):!0})}function $e(){const r=document.querySelector("#app");if(!r)return;r.innerHTML=`
    <div class="portal-shell">
      <header class="portal-header">
        <div class="brand-group">
          <h1 class="brand-title">Deniz Yıldızı</h1>
          <span class="brand-kicker">Özel Gösterim · Ayça</span>
        </div>
        <div class="header-stat" id="header-watched-stat">
          <span>0 / 0 İzlendi</span>
        </div>
      </header>

      <section class="hero-slot" id="hero-slot" aria-label="Kaldığın Yerden Devam Et"></section>

      <section class="player-section" id="player-section" aria-label="Video Oynatıcı">
        <div class="player-stage-frame">
          <div class="player-mount" id="player-mount"></div>
        </div>

        <div class="player-placeholder-notice" id="player-placeholder-notice" role="status">
          <span id="player-placeholder-text">Bu bölüm henüz yüklenmedi. Şimdilik 1. Bölüm demo akışını test edebilirsin.</span>
          <button type="button" class="btn-ghost" id="btn-jump-demo">
            <i data-lucide="play"></i>
            <span>1. Bölüme Dön</span>
          </button>
        </div>

        <div class="player-meta-bar" id="player-meta-bar"></div>
      </section>

      <section class="episodes-section" aria-label="1. Sezon Bölümleri">
        <div class="section-toolbar">
          <div class="section-heading-group">
            <h2 class="section-title">1. Sezon</h2>
            <p class="section-caption" id="episodes-count-caption">0 / 0 bölüm</p>
          </div>

          <div class="toolbar-controls">
            <div class="filter-tabs" role="tablist" aria-label="Bölüm filtresi">
              <button type="button" class="filter-tab is-active" data-filter="all" role="tab" aria-selected="true">Tümü</button>
              <button type="button" class="filter-tab" data-filter="unwatched" role="tab" aria-selected="false">İzlenmedi</button>
              <button type="button" class="filter-tab" data-filter="watched" role="tab" aria-selected="false">İzlendi</button>
            </div>

            <label class="search-box">
              <i data-lucide="search"></i>
              <input
                type="search"
                id="episode-search-input"
                class="search-input"
                placeholder="Bölüm ara..."
                autocomplete="off"
              />
            </label>
          </div>
        </div>

        <div class="episodes-list" id="episodes-grid"></div>
      </section>

      <footer class="portal-footer">
        <span>Deniz Yıldızı · Özel Arşiv</span>
        <span>İzleme ilerlemesi bu cihazda saklanır</span>
      </footer>
    </div>
  `,q();const e=r.querySelectorAll(".filter-tab");e.forEach(s=>{s.addEventListener("click",()=>{const n=s.dataset.filter;!n||n===c.filter||(c.filter=n,e.forEach(o=>{const l=o.dataset.filter===c.filter;o.classList.toggle("is-active",l),o.setAttribute("aria-selected",String(l))}),L())})});const t=r.querySelector("#episode-search-input");t==null||t.addEventListener("input",()=>{c.searchQuery=t.value,L()});const i=r.querySelector("#btn-jump-demo");i==null||i.addEventListener("click",()=>{const s=c.episodes.find(n=>!!n.streamUrl)??c.episodes[0];s&&E(s.id,!0)})}function P(){const r=document.querySelector("#header-watched-stat span");if(!r)return;const e=c.episodes.length,t=c.episodes.filter(i=>{var s;return(s=c.progressMap[i.id])==null?void 0:s.watched}).length;r.textContent=`${t} / ${e} İzlendi`}function D(){var p,v;const r=document.querySelector("#hero-slot");if(!r)return;const e=U();if(!e){r.innerHTML="";return}const t=c.progressMap[e.id],i=j(t,e.duration),s=!!(t&&(t.currentTime>3||t.watched)),n=t!=null&&t.duration&&t.duration>0?t.duration:e.duration,o=Math.max(0,n-((t==null?void 0:t.currentTime)??0)),l=s?"Kaldığın Yerden Devam Et":"Gösterime Hazır",u=t!=null&&t.watched?"Baştan İzle":s?`Devam Et (${T(t.currentTime)})`:"İzlemeye Başla",d=t!=null&&t.watched?"Tamamlandı · %100":s?`${T(t.currentTime)} / ${T(n)} · ${x(o)} kaldı`:`${x(n)} · ${e.quality}`;r.innerHTML=`
    <article class="hero-band">
      <div class="hero-content">
        <span class="hero-eyebrow">${m(l)}</span>
        <h2 class="hero-title">${m(e.title)}</h2>
        ${e.subtitle?`<p class="hero-subtitle">${m(e.subtitle)}</p>`:""}

        <div class="hero-progress-wrap">
          <div class="hero-progress-meta">
            <span>Sezon ${N(e.season)} · Bölüm ${N(e.episode)}</span>
            <span id="hero-progress-label">${m(d)}</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" id="hero-progress-fill" style="width: ${i}%"></div>
          </div>
        </div>

        <div class="hero-actions">
          <button type="button" class="btn-primary" id="hero-resume-btn">
            <i data-lucide="play"></i>
            <span>${m(u)}</span>
          </button>
          ${s&&!(t!=null&&t.watched)?`<button type="button" class="btn-ghost" id="hero-restart-btn">
                   <i data-lucide="rotate-ccw"></i>
                   <span>Baştan Başlat</span>
                 </button>`:""}
        </div>
      </div>

      <div class="hero-still-wrap">
        <img src="${m(e.posterUrl)}" alt="${m(e.title)}" />
        ${i>0?`<div class="hero-still-progress"><div class="hero-still-progress-fill" id="hero-still-progress-fill" style="width: ${i}%"></div></div>`:""}
      </div>
    </article>
  `,q(),(p=r.querySelector("#hero-resume-btn"))==null||p.addEventListener("click",()=>{E(e.id,!0,t!=null&&t.watched?0:void 0)}),(v=r.querySelector("#hero-restart-btn"))==null||v.addEventListener("click",()=>{E(e.id,!0,0)})}function I(){var u,d,p,v;const r=document.querySelector("#player-meta-bar"),e=document.querySelector("#player-placeholder-notice"),t=document.querySelector("#player-placeholder-text");if(!r)return;const i=B(c.activeEpisodeId);if(!i){r.innerHTML="",e==null||e.classList.remove("is-visible");return}const s=c.episodes.findIndex(y=>y.id===i.id),n=s>0?c.episodes[s-1]:void 0,o=s>=0&&s<c.episodes.length-1?c.episodes[s+1]:void 0,l=!!((u=c.progressMap[i.id])!=null&&u.watched);e&&t&&(i.streamUrl?e.classList.remove("is-visible"):(t.textContent=`${i.title} için R2 medya akışı henüz eklenmedi. Oynatıcıyı test etmek için 1. Bölüm demo akışına dönebilirsin.`,e.classList.add("is-visible"))),r.innerHTML=`
    <div class="player-meta-info">
      <div class="player-meta-kicker">
        Sezon ${N(i.season)} · Bölüm ${N(i.episode)} · ${m(i.quality)} · ${m(x(i.duration))}
      </div>
      <h3 class="player-meta-title">${m(i.title)}</h3>
      ${i.subtitle?`<p class="player-meta-sub">${m(i.subtitle)}</p>`:""}
    </div>

    <div class="player-meta-actions">
      <button type="button" class="watched-toggle-btn ${l?"is-watched":""}" id="active-watched-toggle">
        <i data-lucide="check"></i>
        <span>${l?"İzlendi":"İzlendi İşaretle"}</span>
      </button>
      ${n?`<button type="button" class="btn-ghost" id="meta-prev-btn">
               <i data-lucide="chevron-left"></i>
               <span>Önceki</span>
             </button>`:""}
      ${o?`<button type="button" class="btn-ghost" id="meta-next-btn">
               <span>Sonraki</span>
               <i data-lucide="chevron-right"></i>
             </button>`:""}
    </div>
  `,q(),(d=r.querySelector("#active-watched-toggle"))==null||d.addEventListener("click",()=>{se(i)}),(p=r.querySelector("#meta-prev-btn"))==null||p.addEventListener("click",()=>{n&&E(n.id,!1)}),(v=r.querySelector("#meta-next-btn"))==null||v.addEventListener("click",()=>{o&&E(o.id,!1)})}function L(){const r=document.querySelector("#episodes-grid"),e=document.querySelector("#episodes-count-caption");if(!r)return;const t=Ce();if(e&&(e.textContent=`${t.length} / ${c.episodes.length} bölüm`),t.length===0){r.innerHTML=`
      <div class="empty-state">
        Aradığın kritere uygun bölüm bulunamadı. Filtreyi veya arama metnini temizlemeyi dene.
      </div>
    `;return}r.innerHTML=t.map(i=>{const s=c.progressMap[i.id],n=j(s,i.duration),o=!!(s!=null&&s.watched),l=i.id===c.activeEpisodeId,u=!i.streamUrl;let d=u?"Hazırlanıyor":`${x(i.duration)} · ${i.quality}`;return o?d=`${x(i.duration)} · İzlendi`:s&&s.currentTime>3&&(d=`${T(s.currentTime)} · %${n}`),`
        <article
          class="episode-row ${l?"is-playing":""} ${o?"is-watched":""} ${u?"is-upcoming":""}"
          data-episode-id="${m(i.id)}"
        >
          <button
            type="button"
            class="episode-still-btn"
            data-action="play"
            data-episode-id="${m(i.id)}"
            aria-label="${m(i.title)} izle"
          >
            <img
              class="episode-still-img"
              src="${m(i.posterUrl)}"
              alt="${m(i.title)}"
              loading="lazy"
            />
            <span class="episode-still-hover" aria-hidden="true">
              <i data-lucide="play"></i>
            </span>
            <div class="card-progress-bar" ${n===0?'style="opacity: 0"':""}>
              <div class="card-progress-fill" style="width: ${n}%"></div>
            </div>
          </button>

          <div class="episode-row-main">
            <div class="episode-row-heading">
              <span class="episode-index">${N(i.episode)}</span>
              <button
                type="button"
                class="episode-title-btn"
                data-action="play"
                data-episode-id="${m(i.id)}"
              >
                ${m(i.title)}
              </button>
            </div>
            ${i.subtitle?`<p class="episode-subtitle">${m(i.subtitle)}</p>`:""}
            <div class="episode-meta-line">
              ${l?'<span class="episode-playing-label">Oynatılıyor</span><span>·</span>':""}
              <span data-role="progress-text">${m(d)}</span>
            </div>
          </div>

          <div class="episode-row-actions">
            <button
              type="button"
              class="row-watched-btn ${o?"is-watched":""}"
              data-action="toggle-watched"
              data-episode-id="${m(i.id)}"
              aria-pressed="${o}"
              aria-label="${m(i.title)} izlendi olarak işaretle"
              title="${o?"İzlendi işaretini kaldır":"İzlendi olarak işaretle"}"
            >
              <i data-lucide="check"></i>
              <span>${o?"İzlendi":"İşaretle"}</span>
            </button>
          </div>
        </article>
      `}).join(""),q(),r.querySelectorAll('[data-action="play"]').forEach(i=>{i.addEventListener("click",()=>{const s=i.dataset.episodeId;s&&E(s,!0)})}),r.querySelectorAll('[data-action="toggle-watched"]').forEach(i=>{i.addEventListener("click",()=>{const s=i.dataset.episodeId,n=B(s??null);n&&se(n)})})}function Ne(r){const e=B(r);if(!e)return;const t=c.progressMap[r],i=j(t,e.duration),s=document.querySelector(`[data-episode-id="${CSS.escape(r)}"]`);if(s){const o=s.querySelector(".card-progress-bar");o&&(o.style.opacity=i>0?"1":"0");const l=s.querySelector(".card-progress-fill");l&&(l.style.width=`${i}%`);const u=s.querySelector('[data-role="progress-text"]');u&&t&&(u.textContent=t.watched?`${x(e.duration)} · İzlendi`:`${T(t.currentTime)} · %${i}`)}const n=U();if(n&&n.id===r){const o=document.querySelector("#hero-progress-fill"),l=document.querySelector("#hero-still-progress-fill"),u=document.querySelector("#hero-progress-label");if(o&&(o.style.width=`${i}%`),l&&(l.style.width=`${i}%`),u&&t){const d=t.duration>0?t.duration:e.duration,p=Math.max(0,d-t.currentTime);u.textContent=t.watched?"Tamamlandı · %100":`${T(t.currentTime)} / ${T(d)} · ${x(p)} kaldı`}}}function se(r){const e=Le(r.id,r.duration);c.progressMap[r.id]=e,P(),D(),I(),L()}function E(r,e,t){const i=B(r);if(!i)return;c.activeEpisodeId=i.id;const s=t!==void 0?t:Se(i);if(I(),L(),O&&O.loadEpisode(i,s,c.episodes),e){const n=document.querySelector("#player-section");n==null||n.scrollIntoView({behavior:"smooth",block:"start"})}}function Ae(){const r=document.querySelector("#player-mount");r&&(O=new Ee(r,{onTimeUpdate(e,t,i){var l;const s=!!((l=c.progressMap[e])!=null&&l.watched);if(!(J!==e||Math.abs(t-Q)>=1.5||i>0&&t/i>=.92&&!s))return;J=e,Q=t;const o=Te(e,t,i);c.progressMap[e]=o,!s&&o.watched?(P(),D(),I(),L()):Ne(e)},onEpisodeEnd(e){const t=B(e),i=xe(e,t==null?void 0:t.duration);c.progressMap[e]=i,P(),D(),I(),L()},onSelectEpisode(e){E(e,!1)},onToggleTheater(e){var t;c.isTheater=e,document.body.classList.toggle("theater-active",e),(t=document.querySelector("#player-section"))==null||t.classList.toggle("is-theater",e)}}))}async function Fe(){$e();try{const e=await fetch("./episodes.json",{cache:"no-cache"});if(!e.ok)throw new Error(`episodes.json yüklenemedi (${e.status})`);const t=await e.json();c.episodes=Array.isArray(t)?t:[]}catch(e){const t=document.querySelector("#episodes-grid");t&&(t.innerHTML=`<div class="empty-state">Bölüm listesi yüklenirken bir sorun oluştu: ${m(String(e))}</div>`);return}Ae(),P(),D();const r=U()??c.episodes[0];r?E(r.id,!1):L()}Fe();
