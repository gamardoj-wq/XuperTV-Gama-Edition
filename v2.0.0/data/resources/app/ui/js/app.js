!function(){"use strict";var e="3.1.97";function t(e){return'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 3.2l4.1 8.3 9.2 1.3-6.7 6.5 1.6 9.1-8.2-4.3-8.2 4.3 1.6-9.1-6.7-6.5 9.2-1.3z" fill="'+(e?"currentColor":"none")+'" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>'}function a(e,t,a){var n=document.createElement(e);return t&&(n.className=t),null!=a&&(n.textContent=a),n}function n(e){return document.getElementById(e)}function r(e){if(e)for(;e.firstChild;)e.removeChild(e.firstChild)}function i(e,t,a,n,r){return e.style.position="absolute",e.style.left=t+"px",e.style.top=a+"px",void 0!==n&&(e.style.width=n+"px"),void 0!==r&&(e.style.height=r+"px"),e}function o(e,t){for(;e&&e!==document;){if(1===e.nodeType){var a=e.matches||e.webkitMatchesSelector||e.mozMatchesSelector||e.msMatchesSelector;if(a&&a.call(e,t))return e}e=e.parentNode}return null}function l(e,t){for(;e&&e!==document&&e!==document.body;){if(1===e.nodeType)if(t){if(e.scrollWidth>e.clientWidth+4){var a=window.getComputedStyle?window.getComputedStyle(e).overflowX:"";if("auto"===a||"scroll"===a||e.classList.contains("catalog-rail")||e.classList.contains("scrollable")||e.classList.contains("search-suggestions"))return e}}else if(e.scrollHeight>e.clientHeight+4){var n=window.getComputedStyle?window.getComputedStyle(e).overflowY:"";if("auto"===n||"scroll"===n||e.classList.contains("scrollable")||e.classList.contains("search-results")||e.classList.contains("da-body")||e.classList.contains("pc-list")||e.classList.contains("settings-body")||e.classList.contains("pe-seasons")||e.classList.contains("pe-episodes"))return e}e=e.parentNode}return null}function s(e){return e<10?"0"+e:""+e}function c(e){return(e=String(e).toLowerCase()).normalize&&(e=e.normalize("NFD").replace(/[\u0300-\u036f]/g,"")),e}window.APP_VERSION=e;var d=["Acción","Drama","Comedia","Suspenso","Aventura","Animación","Familiar","Ciencia ficción"],u=[],p={Destacado:"destacado","Película":"pelicula",Serie:"serie",Gratis:"gratis",Infantil:"infantil",UHD:"uhd",Extra:"extra"};function f(e,t,a){for(var n=1;n<=t;n++){var r=d[(a+n)%d.length],i=d[(a+n+3)%d.length];u.push({id:u.length+1,title:e+" demo "+s(n),category:p[e]||"",score:(7.9+(a+n)%16/10).toFixed(1),year:2018+(a+n)%7,duration:1+(a+n)%2+" h "+(10+(7*a+5*n)%45)+" min",genres:r===i?[r]:[r,i],director:"Director demo "+s(n),actors:"Actor demo "+s(n)+", Actriz demo "+s(n+1),synopsis:"Sinopsis de demostración para "+e.toLowerCase()+" demo "+s(n)+'. Este texto sólo existe para comprobar el recorte a dos líneas, el interlineado y la sangría de la etiqueta "Sinopsis :" definidos en activity_voddetails.',kind:e.toLowerCase()})}}f("Destacado",5,1),f("Película",7,2),f("Serie",7,3),f("Gratis",5,4),f("Infantil",8,5),f("UHD",4,6),f("Extra",4,7);var v=window.XUPERTV_API||{},h=/[?&]service=([^&]+)/.exec(window.location.search||"");h&&(v.devServiceUrl=decodeURIComponent(h[1]));var g={loading:!1,source:"demo",error:null},m={refreshing:!1,lastSync:0,roots:0,error:null},y=["featured","movies","series","anime","kids","free"];function b(e){if("[object Array]"===Object.prototype.toString.call(e))return e;if(!e)return[];for(var t=["items","movies","results","recommendList","movieList","totalMovieList","programList","data"],a=0;a<t.length;a++){if("[object Array]"===Object.prototype.toString.call(e[t[a]]))return e[t[a]];if(e[t[a]]&&"object"==typeof e[t[a]]){var n=b(e[t[a]]);if(n.length)return n}}return[]}function C(e){var t=v[e+"Url"];if(t)return String(t);var a=String(v.baseUrl||"").replace(/\/$/,""),n=String(v[e+"Path"]||"");return a&&n?a+("/"===n.charAt(0)?n:"/"+n):""}function w(){var e=v.session||{};return{userId:String(e.userId||""),userToken:String(e.userToken||""),portalCode:String(e.portalCode||""),homePageCode:String(e.homePageCode||""),version:String(e.version||"4.34.4")}}function S(){var e=w();return!!(e.userId&&e.userToken&&e.portalCode)}function x(e,t){var a=w();return"catalog"===e?{userId:a.userId,userToken:a.userToken,portalCode:a.portalCode,homePageCode:a.homePageCode,version:a.version}:"search"===e?{userToken:a.userToken,userId:a.userId,portalCode:a.portalCode,columnId:"",value:t||"",type:"",pageSize:20,pageNum:1,filter:""}:{userToken:a.userToken,userId:a.userId,portalCode:a.portalCode,programId:t}}function M(e){return e?(e=String(e),/^https?:\/\//i.test(e)||0===e.indexOf("data:")?e:v.imageBaseUrl?String(v.imageBaseUrl).replace(/\/$/,"")+"/"+e.replace(/^\//,""):e):""}function k(e,t){return null==e||""===e?t:String(e)}function _(e){return!!e&&("movie"===e.type||"película"===e.kind||"pelicula"===e.category?!!(e.seasons&&e.seasons.length>1)||!!(e.episodes&&e.episodes.length>1):"teleplay"===e.type||"series"===e.type||"serie"===e.kind||e.category&&-1!==e.category.indexOf("serie")||e.episodes&&e.episodes.length>1||e.seasons&&e.seasons.length>0||e.volumeCount&&parseInt(e.volumeCount,10)>1)}function L(e,t){var a=(e=e||{}).genres||e.genre||[];"string"==typeof a&&(a=a.split(",")),"[object Array]"!==Object.prototype.toString.call(a)&&(a=[]);for(var n=[],r=0;r<a.length;r++)n.push("string"==typeof a[r]?a[r]:a[r].name||"");var i=e.duration||e.runtime||e.runtimeMinutes||"";"number"==typeof i&&(i=Math.floor(i/60)+" h "+i%60+" min");var o=k(e.type||e.programType,""),l="teleplay"===o||"series"===o||"serie"===c(k(e.kind||"",""))||-1!==c(k(e.category||"","")).indexOf("serie")||e.episodes&&e.episodes.length>0||e.seasons&&e.seasons.length>0||e.volumeCount&&parseInt(e.volumeCount,10)>1||e.volumnCount&&parseInt(e.volumnCount,10)>1;return{id:k(e.id||e.vodId||e.programId||e.program_id||e.tmdb_id,"api-"+t),title:k(e.title||e.name||e.programName||e.programTitle||e.original_title,"Sin título"),category:c(k(e.category||e.section||e.collection||e.homeSection,"")),score:k(e.score||e.vote_average||e.rating||e.movieRate||e.programScore,"—"),year:k(e.year||e.release_year||e.programYear||(e.releaseDate||e.releaseTime||e.release_date||"").slice(0,4),"—"),duration:k(i,"—"),genres:n.length?n:["Sin clasificar"],director:k(e.director,"—"),actors:k(e.actors||e.actorDisplay||e.cast,"—"),synopsis:k(e.synopsis||e.overview||e.description||e.programUpdateContent,"Sin sinopsis disponible."),kind:l?"serie":k(e.kind||e.media_type,"película"),poster:M(e.posterUrl||e.poster_url||e.poster||e.poster_path||e.image||e.imageUrl||e.cover||e.coverUrl||e.programPoster||e.programImage),landscape:M(e.landscapeUrl||e.landscape_url||e.landscape||e.wideImage||e.bannerImage),backdrop:M(e.backdropUrl||e.backdrop_url||e.backdrop||e.backdrop_path),streamUrl:e.streamUrl||e.stream_url||"",type:o||(l?"teleplay":"movie"),row:k(e.row,""),alias:k(e.alias,""),country:k(e.country||e.originalCountry,""),releaseDate:k(e.releaseDate||e.releaseTime,""),tagline:k(e.tagline||e.viewPoint,""),volumeCount:parseInt(e.volumeCount||e.volumnCount,10)||0,updateCount:parseInt(e.updateCount,10)||0,episodes:e.episodes||[],seasons:e.seasons||[],moreAudio:void 0!==e.moreAudio?e.moreAudio:0,moreSubtitle:void 0!==e.moreSubtitle?e.moreSubtitle:0,external:!0===e.external,externalUrl:k(e.externalUrl||e.external_url,""),portal:!0===e.portal,_portal:!e.external&&(!0===e.portal||!0===e._portal||(v&&"portal"===v.mode&&!1!==e.portal&&String(e.id||"").length>10))}}function T(e,t,a){a=a||{};var n=new XMLHttpRequest,r=!1,i=parseInt(v.timeoutMs,10)||1e4;function o(e,a){r||(r=!0,t(e,a))}n.open(a.method||"GET",e,!0),n.timeout=i;var l=v.headers||{};for(var s in l)Object.prototype.hasOwnProperty.call(l,s)&&n.setRequestHeader(s,l[s]);void 0===a.body||l["Content-Type"]||l["content-type"]||n.setRequestHeader("Content-Type","application/json;charset=utf-8"),n.onreadystatechange=function(){if(4===n.readyState)if(n.status<200||n.status>=300)o("HTTP "+n.status);else try{o(null,JSON.parse(n.responseText))}catch(e){o("La API no devolvió JSON válido")}},n.onerror=function(){o("Error de red o CORS")},n.ontimeout=function(){o("Tiempo de espera agotado")};try{n.send(void 0===a.body?null:JSON.stringify(a.body))}catch(e){o(e.message||"No se pudo iniciar la petición")}}function E(e){return c(String(e||"")).replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}function D(e){var t=String(e&&(e.title||e.name)||"")+" "+String(e&&e.alias||""),a=/\b(?:t|temp\.?|temporada|season|s)\s*(\d{1,2})\b/i.exec(t),n=a?parseInt(a[1],10):0;return!n||n>99?0:n}function I(e){return E(String(e&&e.title||"").replace(/\s*[-–:|]?\s*(?:t|temp\.?|temporada|season|s)\s*\d{1,2}\s*$/i,""))}function A(e){var t=String(e||"").toLowerCase();return!!t&&(!!/[ãõç]/.test(t)||(!!/^(os|as)\s+(simpsons|vingadores|forças|forcas)\b/.test(t)||(!!/(gatinhos|gatinhas|vingadores|monstros|guerreiros|sobre rodas|casa d[oa]s?\b)/.test(t)||(!!/\b(não|nao|uma|você|voce|menino|menina|mulher|garota|garoto|escola|ilha)\b/.test(t)||/(nhos|nhas)\b/.test(t)))))}function O(e){var t=parseInt(e&&e.moreAudio,10)||0,a=parseInt(e&&e.moreSubtitle,10)||0,n=parseFloat(e&&e.score);return 1e3*t+100*a+(isFinite(n)?n:0)}function P(e){if(!e||!_(e))return null;var t=String(e.title||e.alias||"").replace(/\s+/g," ").replace(/^\s+|\s+$/g,""),a=/^(.*?)(?:\s*[-–:|]?\s*(?:temporada|season)\s*(\d+)|\s*[-–:|]?\s*[st]\s*0?(\d+))\s*$/i.exec(t);if(!a||!a[1])return null;var n=parseInt(a[2]||a[3],10);return!n||n>99?null:{title:a[1].replace(/\s+$/,""),number:n}}function q(e,t,a){if(!e.length)return!1;for(var r={},i=0;i<u.length;i++)r[String(u[i].id)]=u[i];u.splice(0,u.length);for(var l=[],s=0;s<e.length;s++){var d=L(e[s],s+1);a&&!1!==e[s].portal&&(d._portal=!0);var p=r[String(d.id)];p&&(p.episodes&&(d.episodes=p.episodes),p.seasons&&(d.seasons=p.seasons),p._detailsLoaded&&(d._detailsLoaded=!0),!d.streamUrl&&p.streamUrl&&(d.streamUrl=p.streamUrl)),l.push(d)}for(var f=function(e){for(var t={},a=[],n=0;n<e.length;n++){var r=P(e[n]);r?(t[i=c(r.title)]||(t[i]={title:r.title,items:[]}),t[i].items.push({item:e[n],number:r.number})):a.push(e[n])}for(var i in t)if(t.hasOwnProperty(i)){var o=t[i];if(o.items.length<2)a.push(o.items[0].item);else{o.items.sort(function(e,t){return e.number-t.number});var l=o.items[0].item,s={};l._catalogSeasons=[],l._seriesGroup=!0,l._seriesTitle=o.title,l.title=o.title,l.alias=o.title,l.seasons=[];for(var d=0;d<o.items.length;d++){for(var u=o.items[d],p=String(u.item.category||"").split(","),f=0;f<p.length;f++)p[f]&&(s[p[f]]=!0);var v={id:u.item.id,number:u.number,title:o.title};l._catalogSeasons.push(v),l.seasons.push(v)}l.category=Object.keys(s).join(","),a.push(l)}}return a}(function(e){if(!e||!e.length)return e;var t,a,n,r={},i=[],o=[];for(t=0;t<e.length;t++)n=E((a=e[t]).alias)||E(a.title),r[n+="|"+D(a)]||(r[n]=[],i.push(n)),r[n].push(a);for(t=0;t<i.length;t++){var l,s,c=r[i[t]],d=null,u=!1,p=!0,f=I(c[0]);if(c.length<2)o.push(c[0]);else{for(l=0;l<c.length;l++)A(c[l].title)&&(u=!0),I(c[l])!==f&&(p=!1);if(u||p){for(l=0;l<c.length;l++)A((s=c[l]).title)||(!d||O(s)>O(d))&&(d=s);if(!d)for(l=0;l<c.length;l++)(!d||O(c[l])>O(d))&&(d=c[l]);o.push(d||c[0])}else for(l=0;l<c.length;l++)o.push(c[l])}}return o}(l)),v=0;v<f.length;v++)u.push(f[v]);if(ee.detail){for(var h=!1,m=0;m<u.length;m++)if(String(u[m].id)===String(ee.detail.id)){ee.detail=u[m],h=!0;break}h||(ee.detail=u[0])}return g.source=t,g.error=null,function(){if(Ye){var e=n("home-tabs"),t=!(!e||!e.classList.contains("is-expanded")||e.classList.contains("is-collapsed")),a=!(!ee.focus||void 0===ee.focus._tab),r=!(!ee.focus||!o(ee.focus,"#home-notify")),i=!(!ee.focus||!o(ee.focus,".home-page"));if(Ze=[],et=[],Qt(),Zt(ee.tab,!1),"home"===ee.screen){if(a&&et[ee.tab])kt(et[ee.tab],!0);else if(r){var l=_t(n("home-notify"));l&&kt(l,!0)}else if(i){var s=Ze[Q[ee.tab].page],c=s?_t(s):null;c&&kt(c,!0)}if(t&&e){e.classList.add("is-expanded"),e.classList.remove("is-collapsed");var d=document.querySelector(".home-sidebar-bg");d&&(d.classList.add("is-on"),d.classList.remove("is-collapsed"))}}}xe&&(nr(),ee.searchQuery&&vr()),ee.detail&&Yn(ee.detail)}(),X(),!0}function N(){var e=window.XUPERTV_CATALOG;return e?b(e):[]}function F(){return!window.PalmServiceBridge||window.webOS&&window.webOS.service||(window.webOS=window.webOS||{},window.webOS.service={request:function(e,t){t=t||{};var a=new window.PalmServiceBridge;a.onservicecallback=function(e){var a;try{a=JSON.parse(e)}catch(t){a={returnValue:!1,errorText:e}}!1===a.returnValue?t.onFailure&&t.onFailure(a):t.onSuccess&&t.onSuccess(a)};var n=t.method?e.replace(/\/$/,"")+"/"+t.method:e;return a.call(n,JSON.stringify(t.parameters||{})),a}}),!!(window.webOS&&window.webOS.service&&window.webOS.service.request)}var R="La TV tiene bloqueado el servicio de XuperTV. Desenchufa la TV 10 segundos y vuelve a abrir la app; si sigue igual, reinstala con el instalador.",B=8910;var H={live:null,vod:null};function V(e,t){try{if(!t)return;var a=t.url||"";if(!/^https?:\/\//i.test(a))return;if(/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/i.test(a))return;H[e]={url:a,headers:t.headers||{}}}catch(e){}}function U(e,t,a,n){var r=v.serviceId||"com.webosflux.xuptertv.fidelity.service",i=!1,o=n||parseInt(v.timeoutMs,10)||2e4,l=null,s=!1;function c(n,r){var d,u;if(!i)return n&&!s&&/denied|permission|not permitted/i.test(String(n))?(s=!0,void function(e,t,a,n){var r=!1,i=null,o=null,l=n||parseInt(v.timeoutMs,10)||2e4;function s(e,t){r||(r=!0,i&&(clearTimeout(i),i=null),a(e,t))}i=setTimeout(function(){try{o&&o.abort()}catch(e){}s("El servicio no respondió por la vía local",null)},l+1e3);try{(o=new XMLHttpRequest).open("GET","http://127.0.0.1:"+B+"/"+encodeURIComponent(e)+"?q="+encodeURIComponent(JSON.stringify(t||{})),!0),o.timeout=l,o.onreadystatechange=function(){var e;if(4===o.readyState){if(o.status<200||o.status>=300)return s("Servicio local: HTTP "+o.status,null);try{e=JSON.parse(o.responseText)}catch(e){return s("El servicio local no devolvió JSON válido",null)}return!1===e.returnValue?s(e.errorText||"Error del servicio",null):s(null,e)}},o.onerror=function(){s("No se pudo hablar con el servicio de la TV",null)},o.ontimeout=function(){s("El servicio no respondió por la vía local",null)},o.send(null)}catch(e){s(e.message||"No se pudo hablar con el servicio de la TV",null)}}(e,t,c,o)):(i=!0,l&&(clearTimeout(l),l=null),void a(n?(d=n,u=String(null==d?"":d),/denied|permission|not permitted/i.test(u)?R+" ("+u+")":u):n,r))}if(l=setTimeout(function(){c("El servicio de la TV no respondió en "+Math.round(o/1e3)+" s. Desenchufa la TV de la corriente 10 segundos y vuelve a abrir la app.",null)},o+1e3),F()&&window.PalmServiceBridge)try{return window.webOS.service.request("luna://"+r,{method:e,parameters:t||{},timeout:n||parseInt(v.timeoutMs,10)||2e4,onSuccess:function(e){c(null,e)},onFailure:function(e){c(e&&e.errorText||"Error del servicio XuperTV",null)}}),!0}catch(e){if(!v.devServiceUrl)return c("Error comunicando con el servicio: "+(e.message||e),null),!1}return v.devServiceUrl?(T(String(v.devServiceUrl).replace(/\/$/,"")+"/"+e+"?"+function(e){var t=[];for(var a in e)Object.prototype.hasOwnProperty.call(e,a)&&t.push(encodeURIComponent(a)+"="+encodeURIComponent(e[a]));return t.join("&")}(t||{}),function(e,t){c(e,t)},null),!0):(c("El servicio XuperTV no está disponible",null),!1)}function z(){if(!m.refreshing){m.refreshing=!0,m.error=null,X();var e={},t=0,a=!1,_base=u.slice();!function n(){if(t>=y.length)return m.refreshing=!1,m.lastSync=Date.now(),function(e){var t={},a=[],n={};function r(e){if(e&&e.id){var r=String(e.id);if(t[r]){var i=t[r];for(var o in e)Object.prototype.hasOwnProperty.call(e,o)&&"row"!==o&&""!==e[o]&&"—"!==e[o]&&null!==e[o]&&void 0!==e[o]&&(i[o]=e[o])}else t[r]=e,a.push(r);var l=String(e.category||"").split(",");n[r]=n[r]||{};for(var s=0;s<l.length;s++)l[s]&&(n[r][l[s]]=!0)}}for(var i=0;i<y.length;i++)for(var o=e[y[i]]||[],l=0;l<o.length;l++)o[l].portal=!0,r(o[l]);if(a.length){for(var s=[],c=0;c<a.length;c++){var d=t[a[c]];d.category=Object.keys(n[a[c]]).join(","),s.push(d)}for(var u=function(){for(var e=N(),t=[],a=0;a<e.length;a++)if(e[a]&&e[a].streamUrl){var n={};for(var r in e[a])Object.prototype.hasOwnProperty.call(e[a],r)&&(n[r]=e[a][r]);n.category="demo",n.portal=!1,t.push(n)}return t}(),p=0;p<u.length;p++)s.push(u[p]);(function(){var _ex=[];for(var _i=0;_i<_base.length;_i++){var _b=_base[_i];if(!_b)continue;for(var _j=0;_j<s.length;_j++)if(String(s[_j].id)===String(_b.id)){_b=null;break}if(_b)_ex.push(_b)}s=_ex.concat(s)})(),s.length&&q(s,"portal",!0),window.dispatchEvent(new CustomEvent("xuper-catalog-refreshed"))}}(e),X(),a&&m.retryTimer&&(clearTimeout(m.retryTimer),m.retryTimer=null),void(a||m.retryTimer||(m.error=m.error||"El portal de XuperTV no respondió desde tu red",Qa("El portal de XuperTV no respondió. Reintentando en 20 segundos…"),m.retryTimer=setTimeout(function(){m.retryTimer=null,z()},2e4)));var r=y[t++],i=function(page,attempt){U("home",{root:r,pageNum:page},function(o,l){var items=!o&&l&&!1!==l.returnValue&&l.items||[];if(items.length){e[r]=(e[r]||[]).concat(items),1===page&&m.roots++,a=!0;if(page<3)return setTimeout(function(){i(page+1,0)},300);return n()}if(o&&attempt<1)return setTimeout(function(){i(page,attempt+1)},900);o&&(m.error=o),n()})};i(1,0)}()}}function j(e,t){return q(N(),e||"bundled")?(t&&(g.error=t),X(),!0):(g.error=t||"No hay catálogo local ni remoto",X(),!1)}function W(){if(v.enabled)if("portal"!==v.mode)if("static"!==v.mode){var e=C("catalog");"xuper"!==v.mode||S()?e?(g.loading=!0,X(),T(e,function(e,t){g.loading=!1;var a=function(e){if(!e||"object"!=typeof e)return"";var t=e.returnCode||e.code||e.errorCode||"",a=e.errorMessage||e.message||e.msg||"";return t||a?(t?String(t)+": ":"")+(a?String(a):"La API rechazó la petición"):""}(t);if(e||a||!q(b(t),"api")){var n=e||a||"La API no devolvió películas";j("bundled-fallback",n)||(g.error=n)}X()},"xuper"===v.mode?{method:"POST",body:x("catalog")}:null)):v.useBundledCatalog?j("bundled",null):g.error="Falta baseUrl/catalogUrl del catálogo autorizado":g.error="Falta la sesión XuperTV (userId, userToken y portalCode)"}else j("bundled",null);else!function(){var e,t=(e=window.XUPERTV_PORTAL)?b(e):[];t.length&&q(t,"portal-snapshot",!0),!1!==v.refresh?z():t.length||(g.error="Sin snapshot del portal"),X()}();X()}function X(){var e=n("catalog-feedback"),t=n("catalog-feedback-title"),a=n("catalog-feedback-detail"),r=e&&e.querySelector(".catalog-feedback-mark"),i=n("catalog-feedback-retry"),o=!!g.loading||!!m.refreshing,l=String(g.error||m.error||"").replace(/^\s+|\s+$/g,""),s=o||!!l||!u.length;if(e&&t&&a&&i){if(!s)return e.classList.remove("is-visible"),void e.setAttribute("aria-busy","false");e.classList.add("is-visible"),e.setAttribute("aria-busy",o?"true":"false"),r&&r.classList.toggle("is-loading",o),r&&r.classList.toggle("is-error",!o&&!!l),r&&r.classList.toggle("is-empty",!o&&!l),t.textContent=o?"Cargando catálogo…":l?"No se pudo cargar el catálogo":"El catálogo está vacío",a.textContent=o?"Estamos conectando con el catálogo. Puede tardar más de lo esperado.":l||"No hay títulos disponibles en este momento.",i.style.display=o?"none":"inline-flex",i._catalogWired||(i._activate=function(){g.loading||W()},i.addEventListener("click",i._activate),i._catalogWired=!0)}}function $(e,t){var a=e&&e._seriesGroup?e.id:null,n=e&&e._seriesGroup?e._seriesTitle:null,r=L(t,e.id);for(var i in r)Object.prototype.hasOwnProperty.call(r,i)&&"—"!==r[i]&&""!==r[i]&&"Sin título"!==r[i]&&"Sin sinopsis disponible."!==r[i]&&(e[i]=r[i]);null!==a&&(e.id=a,e.title=n,e.alias=n,e.seasons=e._catalogSeasons||e.seasons)}function G(e,t){if(t=t||function(){},!e)return t(null);if(e._detailsLoaded)return t(e);if(e._detailLoading)return e._detailWait=e._detailWait||[],void e._detailWait.push(t);if("portal"===v.mode&&e._portal)return e._detailLoading=!0,e._detailWait=[t],void U("detail",{contentId:e.id},function(t,a){if(e._detailLoading=!1,!t&&a&&!1!==a.returnValue&&a.item){if($(e,a.item),e.episodes=a.episodes||[],e.seasons=e._catalogSeasons||a.seasons||[],e.seasonId||(e.seasonId=e.id),e.seasons&&e.seasons.length&&e.seasons.sort(function(e,t){return(parseInt(e.number,10)||0)-(parseInt(t.number,10)||0)}),(!e.seasons||!e.seasons.length)&&_(e)){var n=1,r=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");r&&(n=parseInt(r[1],10)||1),e.seasons=[{id:e.id,number:n}]}if(e.seasons&&e.seasons.length){for(var i=0,o=0;o<e.seasons.length;o++)if(e.seasons[o].id===e.id){i=o;break}ee.detailSeason=i}e.episodes&&e.episodes.length&&!ee.detailEpisode&&(ee.detailEpisode=e.episodes[0]),Xi(e),e._detailsLoaded=!0}else e._detailsLoaded=!0,e.episodes||(e.episodes=[]),e.seasons||(e.seasons=[]);var l=e._detailWait||[];e._detailWait=[];for(var s=l.length>0,c=0;c<l.length;c++)l[c](e);ee.detail===e&&"detail"===ee.screen&&(Yn(e),Qn(),s||Fe&&Fe.src&&!Fe.paused||ds(e,ee.detailEpisode))});var a=C("detail");return v.enabled&&a&&("xuper"!==v.mode||S())?(e._detailLoading=!0,void T(a.replace("{id}",encodeURIComponent(e.id)),function(a,n){if(e._detailLoading=!1,!a){var r=b(n),i=r.length?r[0]:n&&(n.item||n.movie||n);i&&"object"==typeof i&&($(e,i),e._detailsLoaded=!0,ee.detail===e&&"detail"===ee.screen&&(Yn(e),Qn(),Fe&&Fe.src&&!Fe.paused||ds(e,ee.detailEpisode)))}t(e)},"xuper"===v.mode?{method:"POST",body:x("detail",e.id)}:null)):t(e)}var J=[],__xLiveBase=J,__xFavList=[],__xFavReturn=null,__xLiveNow=null,K={tv:'<svg viewBox="0 0 33 33"><rect x="3.5" y="7" width="26" height="17" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M11 24.5v3h11v-3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',thumb:'<svg viewBox="0 0 33 33"><path d="M12 15.5V28H7.6A2.6 2.6 0 0 1 5 25.4v-7.3a2.6 2.6 0 0 1 2.6-2.6H12z" fill="currentColor"/><path d="M14 15.6l4.3-9.2a2.2 2.2 0 0 1 4 1.6V13h5.6a2.9 2.9 0 0 1 2.8 3.6l-2 9A3.4 3.4 0 0 1 25.4 28H14z" fill="currentColor"/></svg>',film:'<svg viewBox="0 0 33 33"><circle cx="16.5" cy="16.5" r="11.5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="16.5" cy="16.5" r="2.4" fill="currentColor"/><circle cx="16.5" cy="9.5" r="2.1" fill="currentColor"/><circle cx="16.5" cy="23.5" r="2.1" fill="currentColor"/><circle cx="9.5" cy="16.5" r="2.1" fill="currentColor"/><circle cx="23.5" cy="16.5" r="2.1" fill="currentColor"/></svg>',strip:'<svg viewBox="0 0 33 33"><rect x="4" y="7" width="25" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M9 7v19M24 7v19" stroke="currentColor" stroke-width="1.8"/><rect x="5.6" y="9" width="2.4" height="2.6" fill="currentColor"/><rect x="5.6" y="15.2" width="2.4" height="2.6" fill="currentColor"/><rect x="5.6" y="21.4" width="2.4" height="2.6" fill="currentColor"/><rect x="25" y="9" width="2.4" height="2.6" fill="currentColor"/><rect x="25" y="15.2" width="2.4" height="2.6" fill="currentColor"/><rect x="25" y="21.4" width="2.4" height="2.6" fill="currentColor"/></svg>',kids:'<svg viewBox="0 0 33 33"><circle cx="8.6" cy="8.6" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="24.4" cy="8.6" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="16.5" cy="18" r="9.6" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="13" cy="17" r="1.5" fill="currentColor"/><circle cx="20" cy="17" r="1.5" fill="currentColor"/><ellipse cx="16.5" cy="21.6" rx="2.4" ry="1.7" fill="currentColor"/></svg>',anime:'<svg viewBox="0 0 33 33"><circle cx="8.5" cy="9" r="4.5" fill="currentColor"/><circle cx="24.5" cy="9" r="4.5" fill="currentColor"/><path d="M16.5 9c5.8 0 10.5 4.6 10.5 10.3 0 5.7-4.7 9.7-10.5 9.7S6 25 6 19.3C6 13.6 10.7 9 16.5 9z" fill="currentColor"/><circle cx="12.5" cy="18" r="1.6" fill="#0b0b0b"/><circle cx="20.5" cy="18" r="1.6" fill="#0b0b0b"/><ellipse cx="16.5" cy="23" rx="3" ry="2" fill="#0b0b0b"/></svg>',compass:'<svg viewBox="0 0 33 33"><circle cx="16.5" cy="16.5" r="11.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M22 11l-3.2 7.8L11 22l3.2-7.8z" fill="currentColor"/></svg>',novel:'<svg viewBox="0 0 33 33"><path d="M5 6.5h9.5c2.2 0 3.7 1 4.5 2.3.8-1.3 2.3-2.3 4.5-2.3H28v20h-5.5c-2.1 0-3.4.6-4.5 1.8-1.1-1.2-2.4-1.8-4.5-1.8H5z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M18 9v19" stroke="currentColor" stroke-width="2.2"/></svg>',history:'<svg viewBox="0 0 33 33"><circle cx="16.5" cy="17" r="10.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16.5 10.5V17l5 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M8 7v6h6" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',pluto:'<svg viewBox="0 0 33 33"><circle cx="16.5" cy="16.5" r="10.5" fill="none" stroke="currentColor" stroke-width="2.4"/><ellipse cx="16.5" cy="16.5" rx="4.6" ry="10.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 16.5h21" stroke="currentColor" stroke-width="2"/><circle cx="24" cy="28.6" r="2.4" fill="currentColor"/></svg>',plex:'<svg viewBox="0 0 33 33"><path d="M9 5.5l11 11-11 11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 5.5l11 11-11 11" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/></svg>',freetv:'<svg viewBox="0 0 33 33"><rect x="4" y="7" width="25" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M13 12.5l8 4.5-8 4.5z" fill="currentColor" stroke="none"/><path d="M11 28h11" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'},Q=[{label:"TV",page:0,icon:"tv"},{label:"PLUTO TV",page:-2,icon:"pluto",action:"pluto"},{label:"PLEX TV",page:-3,icon:"plex",action:"plex"},{label:"DESTACADOS",page:1,icon:"thumb"},{label:"PELÍCULA",page:2,icon:"film"},{label:"SERIES",page:3,icon:"strip"},{label:"KIDS",page:4,icon:"kids"},{label:"ANIME",page:5,icon:"anime"},{label:"NOVELAS",page:6,icon:"novel"}],Y=[{id:"profile",label:"Mi cuenta",desc:"Tu perfil en este equipo",group:"Tu cuenta"},{id:"history",label:"Mi lista",desc:"Historial y favoritos",group:"Tu cuenta"},{id:"playback",label:"Configuración global",desc:"Subtítulos y preferencias",group:"Aplicación"},{id:"parent",label:"Control parental",desc:"Bloqueo de contenido adulto",group:"Aplicación"},{id:"display",label:"Pantalla y compatibilidad",desc:"Ajuste de imagen en pantallas recortadas",group:"Aplicación"},{id:"netdiag",label:"Diagnóstico",desc:"Pruebas de red y streaming",group:"Sistema"},{id:"maintenance",label:"Mantenimiento",desc:"Limpieza, restablecer y reiniciar",group:"Sistema"},{id:"controls",label:"Controles y conexiones",desc:"Bluetooth, Wi-Fi, controles y dispositivos",group:"Sistema"},{id:"updates",label:"Agregar y actualizaciones",desc:"Listas M3U, IPTV y app",group:"Sistema"},{id:"feedback",label:"Ayuda y funcionamiento",desc:"Guía de botones y controles",group:"Sistema"},{id:"about",label:"Requisitos",desc:"Requisitos, componentes y consejos",group:"Sistema"}],Z={updates:'<svg viewBox="0 0 32 32"><path d="M16 4v15" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M9.5 13.5L16 20l6.5-6.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 24v3h22v-3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',controls:'<svg viewBox="0 0 32 32"><rect x="3" y="10" width="26" height="14" rx="7" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M10 14v6M7 17h6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="22" cy="17" r="1.8" fill="currentColor"/><circle cx="25" cy="14" r="1.4" fill="currentColor"/></svg>',profile:'<svg viewBox="0 0 32 32"><circle cx="16" cy="10" r="5"/><path d="M6 27c.7-6 4.3-9 10-9s9.3 3 10 9"/></svg>',history:'<svg viewBox="0 0 32 32"><rect x="4" y="4" width="9" height="9"/><rect x="19" y="4" width="9" height="9"/><rect x="4" y="19" width="9" height="9"/><rect x="19" y="19" width="9" height="9"/></svg>',addons:'<svg viewBox="0 0 32 32"><rect x="5" y="5" width="9" height="9" rx="1.5"/><rect x="18" y="5" width="9" height="9" rx="1.5"/><rect x="5" y="18" width="9" height="9" rx="1.5"/><path d="M22.5 18v9M18 22.5h9"/></svg>',share:'<svg viewBox="0 0 32 32"><circle cx="8" cy="16" r="3"/><circle cx="24" cy="7" r="3"/><circle cx="24" cy="25" r="3"/><path d="M10.6 14.5l10.8-6M10.6 17.5l10.8 6"/></svg>',parent:'<svg viewBox="0 0 32 32"><rect x="7" y="14" width="18" height="14" rx="2"/><path d="M11 14V10a5 5 0 0 1 10 0v4"/><path d="M16 19v4"/></svg>',display:'<svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="18" rx="2"/><path d="M10 28h12M16 24v4"/><path d="M8 10h16v10H8z"/></svg>',playback:'<svg viewBox="0 0 32 32"><rect x="4" y="6" width="24" height="20" rx="3"/><path d="M13 11l8 5-8 5z"/></svg>',netdiag:'<svg viewBox="0 0 32 32"><path d="M3 13a19 19 0 0 1 26 0"/><path d="M8 18a12 12 0 0 1 16 0"/><path d="M13 23a6 6 0 0 1 6 0"/><circle cx="16" cy="27.5" r="1.2"/></svg>',maintenance:'<svg viewBox="0 0 32 32"><path d="M20.5 4.5a7 7 0 0 0-6.4 10.2L4.8 24a2.3 2.3 0 0 0 3.2 3.2l9.3-9.3A7 7 0 0 0 27.5 11l-4.4 2.6-3.6-3.6 2.6-4.4a7 7 0 0 0-1.6-1.1z"/><path d="M8.4 25.6h.1"/></svg>',feedback:'<svg viewBox="0 0 32 32"><path d="M6 4h15l5 5v19H6z"/><path d="M20 4v6h6M10 16h12M10 21h8"/></svg>',about:'<svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12"/><path d="M16 14v8M16 10h.1"/></svg>'},ee={screen:"welcome",tab:0,channel:0,focus:null,detail:null,detailReturn:null,detailRange:0,detailSeason:0,detailNeedsRebuild:!1,playerReturn:null,playerMode:"live",playerItem:null,playerEpisode:null,playerSeasonIndex:0,episodeBrowserOpen:!1,categoryPickerOpen:!1,browserSeason:0,episodeBrowserPage:0,audioPreferenceCode:"es-lat",resumePosition:0,streamError:"",streamMode:"smooth",trackIndex:0,channelsOpen:!1,infobar:!0,infoTimer:null,searchQuery:"",searchNumeric:!1,searchSeq:0,searchFocus:null,playback:{streamMode:"smooth",screen:1,audio:0,subLang:0,size:0,style:0,subtitle:!1,subtitleBg:"outline",quality:"1080"},crOn:!1,favs:{},adultEnabled:!1,liveFavorites:{},liveFavoriteData:{},get channels(){return J}};window.X=ee;var te="xuper_local_profile_v1",ae="xuper_global_playback_v1",ne={id:"",createdAt:0,history:[]};function re(e,t){try{var a=localStorage.getItem(e);return a?JSON.parse(a):t}catch(e){return t}}function ie(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch(e){}}function oe(){ie(ae,ee.playback)}function le(e){if(!e||!e.id)return!1;var t=String(e.id),a=!ee.favs[t];return a?ee.favs[t]=!0:delete ee.favs[t],ne.favs=ee.favs,ie(te,ne),a}function se(e){return e?String(e.channelCode||e.streamUrl||e.id||e.index||e.name||""):""}function ce(e){var t=e||{},a=[t.name||"",t.category||"",t.group||"",t.groupTitle||"",t.tags||""].join(" ");return/(^|[^a-z])(xxx|adults?|adultos?|porno|porn|sex|sexual|sexo|erotic|erotica|eroticos|onlyfans|18\+|\+18|playboy|redtraffic|brazzers|bangbros|hentai|xhamster|xnxx|xvideos)([^a-z]|$)/i.test(a)}function de(e){var t=String(Oa||"").replace(/^\s+|\s+$/g,"");return!(!e||!ee.adultEnabled&&ce(e)||xpAdultOnly&&!xpIsAdultChannel(e)||Aa&&!ee.liveFavorites[se(e)]||t&&!(c((e.name||"")+" "+(e.category||"")).indexOf(c(t))>=0))}function ue(e){var t=se(e);if(!t)return!1;var a=!ee.liveFavorites[t];return a?(ee.liveFavorites[t]=!0,ee.liveFavoriteData[t]=__xfavSnap(e)):(delete ee.liveFavorites[t],delete ee.liveFavoriteData[t]),__xfavPersist(),a}
function __xfavClone(v,d){if(v===null||"object"!=typeof v)return v;if(d>4)return void 0;var i,o;if(Object.prototype.toString.call(v)==="[object Array]"){for(o=[],i=0;i<v.length&&i<80;i++){var x=__xfavClone(v[i],d+1);void 0!==x&&o.push(x)}return o}o={};for(var k in v)if(Object.prototype.hasOwnProperty.call(v,k)){var y=__xfavClone(v[k],d+1);void 0!==y&&(o[k]=y)}return o}
function __xfavSnap(e){var o={};if(!e||"object"!=typeof e)return o;for(var k in e){if(!Object.prototype.hasOwnProperty.call(e,k))continue;if(k==="liveAddressList"||k==="fav"||"$"===k.charAt(0))continue;var v=e[k];if(null===v||"string"==typeof v||"number"==typeof v||"boolean"==typeof v)o[k]=v;else if("object"==typeof v){var c=__xfavClone(v,1);void 0!==c&&(o[k]=c)}}return o}
function __xfavPersist(){ne.liveFavorites=ee.liveFavorites;ne.liveFavoriteData=ee.liveFavoriteData;ie(te,ne)}
function __xfavRemember(e){if(!e)return!1;var k=se(e);if(!k||!ee.liveFavorites[k])return!1;var c=ee.liveFavoriteData&&ee.liveFavoriteData[k];if(!c||"object"!=typeof c){ee.liveFavoriteData[k]=__xfavSnap(e);return!0}return!1}
function __xfavRefreshSnapshots(){for(var ch=!1,e=0;e<__xLiveBase.length;e++){var c=__xLiveBase[e];if(!c)continue;var k=se(c);if(!k||!ee.liveFavorites[k])continue;var d=ee.liveFavoriteData[k];if(!d||"object"!=typeof d){ee.liveFavoriteData[k]=__xfavSnap(c);ch=!0;continue}if(c.name&&d.name!==c.name){d.name=c.name;ch=!0}if(c.logo&&d.logo!==c.logo){d.logo=c.logo;ch=!0}if(c.streamUrl&&d.streamUrl!==c.streamUrl){d.streamUrl=c.streamUrl;ch=!0}if(c.channelCode&&d.channelCode!==c.channelCode){d.channelCode=c.channelCode;ch=!0}}ch&&__xfavPersist()}
function __xfavSources(){var o=[];function add(l){if(l&&l.length)for(var i=0;i<l.length;i++)o.push(l[i])}add(__xLiveBase);try{var h=ha&&ha.length?ha:[];for(var i=0;i<h.length;i++){var hc=h[i];if(hc&&hc.channels&&hc.channels.length){var chs=sa(hc);chs&&add(chs)}}}catch(e){}try{var ads=ua();for(var j=0;j<ads.length;j++){var ad=ads[j];if(ad&&ad.channels&&ad.channels.length){var chs2=sa(ad);chs2&&add(chs2)}}}catch(e){}try{if(xpPlutoChannels&&xpPlutoChannels.length)add(xpPlutoChannels)}catch(e){}try{if(xpPlexChannels&&xpPlexChannels.length)add(xpPlexChannels)}catch(e){}return o}
function __xFavBuild(){__xfavRefreshSnapshots();var srcs=__xfavSources(),map={},i,k,c;for(i=0;i<srcs.length;i++){c=srcs[i];if(!c)continue;k=se(c);if(!k||!ee.liveFavorites[k]||map[k])continue;map[k]=c;if(__xfavRemember(c))__xfavPersist()}var out=[],keys=Object.keys(ee.liveFavorites||{});for(i=0;i<keys.length;i++){k=keys[i];if(!ee.liveFavorites[k])continue;var src=map[k]||(ee.liveFavoriteData&&ee.liveFavoriteData[k]);if(!src){if(/^https?:\/\//i.test(k))src={streamUrl:k,name:"Canal favorito"};else src={channelCode:k,name:"Canal favorito"}}var cl=__xfavSnap(src);if(!cl.name)cl.name="Canal favorito";cl.index=out.length+1;cl.fav=!0;out.push(cl)}return out}
function __xSetFav(e,o){o=o||{};var on=!!e,prev=J[ee.channel]||null,prevKey=prev?se(prev):"",prevIdx=Number(ee.channel)||0,was=!!Aa;if(on){if(!was)__xFavReturn={index:prevIdx,key:prevKey};__xFavList=__xFavBuild();J=__xFavList;Aa=!0;var want=null!=o.key?String(o.key):(!1===o.keepKey?"":prevKey),idx=0,found=!1;if(want)for(var i=0;i<J.length;i++)if(se(J[i])===want){idx=i;found=!0;break}if(!found){if(was)idx=null!=o.index?o.index:prevIdx;else idx=0}ee.channel=J.length?Math.max(0,Math.min(J.length-1,idx)):0}else{if(!was){Aa=!1;J=__xLiveBase;return}Aa=!1;J=__xLiveBase;var ret=__xFavReturn,bidx=0,bfound=!1;if(prevKey)for(var j=0;j<J.length;j++)if(se(J[j])===prevKey){bidx=j;bfound=!0;break}if(!bfound&&ret){bidx=Math.max(0,Math.min(J.length-1,Number(ret.index)||0));if(ret.key)for(var k=0;k<J.length;k++)if(se(J[k])===ret.key){bidx=k;break}}if(!bfound&&!ret)bidx=prevIdx;ee.channel=J.length?Math.max(0,Math.min(J.length-1,bidx)):0;__xFavReturn=null}Fa();if(!o.silent){if("home"===ee.screen)$a(Aa,ee.channel);try{Ll(ee.channel)}catch(e){}}}function xpFavCleanChannel(ch){
  var out={};
  if(!ch||"object"!=typeof ch)return out;
  for(var k in ch){
    if(!Object.prototype.hasOwnProperty.call(ch,k))continue;
    if(k==="liveAddressList"||k==="fav"||"$"===k.charAt(0)||"_"===k.charAt(0)||k==="at")continue;
    var v=ch[k];
    if(null===v||"string"==typeof v||"number"==typeof v||"boolean"==typeof v)out[k]=v;
    else if("object"==typeof v){var c=__xfavClone(v,1);void 0!==c&&(out[k]=c)}
  }
  if(!out.group&&out.category)out.group=out.category;
  if(!out.category&&out.group)out.category=out.group;
  return out;
}
function xpFavUrlOfKey(k){
  var d=ee.liveFavoriteData&&ee.liveFavoriteData[k];
  var u=String(d&&(d.streamUrl||d.url)||"");
  if(!u&&/^https?:\/\//i.test(k))u=k;
  return u;
}
function xpFavMatchingKey(url){
  if(!url)return "";
  var u=String(url).trim(),favs=ee.liveFavorites||{};
  for(var k in favs){
    if(!Object.prototype.hasOwnProperty.call(favs,k)||!favs[k])continue;
    if(k===u||xpFavUrlOfKey(k)===u)return k;
  }
  return "";
}
function xpFavKeyMatchesChannel(k,ch){
  var favs=ee.liveFavorites||{};
  if(!k||!favs[k])return false;
  var cu=String(ch&&(ch.streamUrl||ch.url)||"").trim();
  var fu=xpFavUrlOfKey(k);
  if(fu&&cu)return fu===cu;
  return true;
}
function xpIsLiveFavorite(ch){
  if(!ch)return false;
  var key=se(ch);
  if(xpFavKeyMatchesChannel(key,ch))return true;
  var u=String(ch.streamUrl||ch.url||"").trim();
  return !!(u&&xpFavMatchingKey(u));
}
function xpToggleLiveFavorite(ch){
  if(!ch)return false;
  var favs=ee.liveFavorites||(ee.liveFavorites={});
  ee.liveFavoriteData=ee.liveFavoriteData||{};
  var key=se(ch),u=String(ch.streamUrl||ch.url||"").trim(),matches=[];
  for(var k in favs){
    if(!Object.prototype.hasOwnProperty.call(favs,k)||!favs[k])continue;
    if(k===key){if(xpFavKeyMatchesChannel(k,ch))matches.push(k)}
    else if(u&&xpFavUrlOfKey(k)===u)matches.push(k);
  }
  if(matches.length){
    for(var i=0;i<matches.length;i++){delete favs[matches[i]];delete ee.liveFavoriteData[matches[i]]}
    __xfavPersist();
    return false;
  }
  if(!key)return false;
  favs[key]=!0;
  ee.liveFavoriteData[key]=xpFavCleanChannel(ch);
  __xfavPersist();
  return true;
}
function xpFilterFavoriteChannels(list){
  var favs=ee.liveFavorites||{},keys={},urls={},k,u;
  for(k in favs){
    if(!Object.prototype.hasOwnProperty.call(favs,k)||!favs[k])continue;
    keys[k]=!0;
    u=xpFavUrlOfKey(k);
    if(u)urls[u]=!0;
  }
  var out=[],seen={};
  for(var i=0;i<(list||[]).length;i++){
    var ch=list[i];
    if(!ch)continue;
    var key=se(ch);
    var url=String(ch.streamUrl||ch.url||"").trim();
    var ok=!!(url&&urls[url]);
    if(!ok&&key&&keys[key]){
      var fu=xpFavUrlOfKey(key);
      ok=!fu||!url||fu===url;
    }
    if(!ok)continue;
    if(url){if(seen["u:"+url])continue;seen["u:"+url]=1}
    else if(key){if(seen["k:"+key])continue;seen["k:"+key]=1}
    out.push(ch);
  }
  return out;
}
var pe=!1;!function(){var e=re(ae,null);if(e)for(var t in ee.playback)ee.playback.hasOwnProperty(t)&&void 0!==e[t]&&(ee.playback[t]=e[t]);if(!ee.playback.quality||"auto"===ee.playback.quality||"2160"===ee.playback.quality||"4k"===String(ee.playback.quality).toLowerCase()){ee.playback.quality="1080";oe()}try{var a=dl(),n=/^\d{2}(UB|UF|UG|LF)/i.test(String(cl().modelName||"")),r=a>0&&a<3||n;r&&!localStorage.getItem("xuper_legacy_smooth_v1")?(localStorage.setItem("xuper_legacy_smooth_v1","1"),ee.playback.streamMode="smooth",ee.streamMode="smooth",ie(ae,ee.playback)):!e&&r&&(ee.playback.streamMode="smooth",ee.streamMode="smooth")}catch(e){}try{localStorage.getItem("xuper_subtitle_pref_v2")||(ee.playback.subtitle=!1,localStorage.setItem("xuper_subtitle_pref_v2","1"),ie(ae,ee.playback))}catch(e){}try{localStorage.getItem("xuper_aspect_contain_v1")||(ee.playback.screen=1,localStorage.setItem("xuper_aspect_contain_v1","1"),ie(ae,ee.playback))}catch(e){}var i=re(te,null);i&&i.id?(ne=i).history&&ne.history.length||(ne.history=[]):(ne.id="TV-"+String(Date.now()).slice(-8),ne.createdAt=Date.now(),ie(te,ne)),ne.favs||(ne.favs={}),ne.liveFavorites||(ne.liveFavorites={}),ne.liveFavoriteData&&"object"==typeof ne.liveFavoriteData||(ne.liveFavoriteData={}),ne.uiScaleMode||(ne.uiScaleMode="auto"),ee.favs=ne.favs,ee.liveFavorites=ne.liveFavorites,ee.liveFavoriteData=ne.liveFavoriteData,ee.adultEnabled=!0===ne.adultEnabled;try{var _xpPar=JSON.parse(localStorage.getItem("xuper_parental_v1")||"null");_xpPar&&_xpPar.enabled&&(ee.adultEnabled=!1)}catch(_){}}();var fe,ve,he,ge,me,ye,be,Ce,we,Se,xe,Me,ke,_e,Le,Te,Ee,De,Ie,Ae,Oe,Pe,qe,Ne,Fe,Re,Be,He,Ve,Ue,ze,je,We,Xe,$e,Ge,Je,Ke,Qe,Ye=!1,Ze=[],et=[],tt=[],at=[],nt={},rt=[],it="history",ot={},lt={},st=null,ct=null,dt=null,ut=null,pt=null,ft=null,vt="",ht=48,gt=!1,mt=0,yt=null,bt=null;function Ct(e){if(!e)return!1;if(e.offsetWidth<1||e.offsetHeight<1)return!1;if(null===e.offsetParent)return!1;if(Ot&&Ot.isOpen()){var t=Ot.getActiveDialog();if(t&&t.el){for(var a=e;a;){if(a===t.el)return!0;a=a.parentNode}return!1}}if(La)return!!o(e,"#dialog-addons");if(ut)return!!o(e,".catalog-filter-dialog");if(ft)return!!o(e,".pc-favorite-confirm");if(Li)return!!o(e,"#dialog-playsettings");if(Ta)return!!o(e,"#dialog-update");if(_i)return!!o(e,"#player-playsetting-view");if(tr)return!!o(e,".season-popup");var n=o(e,".home-page");if(n&&!n.classList.contains("is-current"))return!1;var r=o(e,".settings-panel");if(r&&!r.classList.contains("is-active"))return!1;var i=o(e,".search-hot");if(i&&i.classList.contains("is-hidden"))return!1;var l=o(e,".search-results");if(l&&!l.classList.contains("is-active"))return!1;var s=o(e,".player-channels");if(s&&!s.classList.contains("is-active"))return!1;var c=o(e,".player-infobar");return!(c&&!c.classList.contains("is-active"))}function wt(){var e=null;if(Ot&&Ot.isOpen()){var t=Ot.getActiveDialog();t&&t.el&&(e=t.el)}if(e||(La?e=n("dialog-addons"):ut?e=ut:ft?e=ft:Li?e=n("dialog-playsettings"):Ta?e=n("dialog-update"):_i?e=n("player-playsetting-view"):tr&&(e=tr)),"detail"!==ee.screen||e)if("search"!==ee.screen||e)if("section"!==ee.screen||e)if("settings"!==ee.screen||e)if("player"!==ee.screen||e){if("home"===ee.screen&&!e){var a=document.querySelector(".home-page.is-current"),r=[],i=function(e){if(e)for(var t=0;t<e.length;t++)Ct(e[t])&&r.push(e[t])};return i(document.querySelectorAll(".home-tabs .focusable")),i(document.querySelectorAll("#home-notify .focusable")),a&&i(a.querySelectorAll(".focusable")),i(document.querySelectorAll(".live-fast .focusable")),i(document.querySelectorAll("#catalog-feedback .focusable")),r}}else e=n("screen-player");else e=n("screen-settings");else e=n("screen-section");else e=n("screen-search");else e=n("screen-detail");for(var o=(e=e||document).querySelectorAll(".focusable"),l=[],s=0;s<o.length;s++)Ct(o[s])&&l.push(o[s]);return l}function St(e,t,a,n){if(e){n=n||190;var r="number"==typeof t&&null!==t,i="number"==typeof a&&null!==a,o=e.scrollLeft||0,l=e.scrollTop||0,s=r?t-o:0,c=i?a-l:0;if(Math.abs(s)<2&&Math.abs(c)<2)return r&&(e.scrollLeft=t),void(i&&(e.scrollTop=a));e._smoothAnim&&(cancelAnimationFrame(e._smoothAnim),e._smoothAnim=null);var d=window.performance&&window.performance.now?window.performance.now():Date.now();e._smoothAnim=requestAnimationFrame(function u(p){var f=(window.performance&&window.performance.now?p:Date.now())-d,v=Math.min(1,f/n),h=v*(2-v);r&&(e.scrollLeft=Math.round(o+s*h)),i&&(e.scrollTop=Math.round(l+c*h)),v<1?e._smoothAnim=requestAnimationFrame(u):(r&&(e.scrollLeft=t),i&&(e.scrollTop=a),e._smoothAnim=null)})}}function xt(e){for(;e&&e!==document&&e!==document.body;){if(1===e.nodeType){if(e.classList&&(e.classList.contains("scrollable")||e.classList.contains("catalog-rail")||e.classList.contains("home-page")||e.classList.contains("pc-list")||e.classList.contains("pcat-grid")||e.classList.contains("search-results")||e.classList.contains("search-grid")||e.classList.contains("search-suggestions")||e.classList.contains("settings-right")||e.classList.contains("settings-body")||e.classList.contains("psv-scroll")||e.classList.contains("dps-body")||e.classList.contains("pe-seasons")||e.classList.contains("pe-episodes")))return e;if(e.scrollHeight>e.clientHeight+4||e.scrollWidth>e.clientWidth+4){var t=window.getComputedStyle?window.getComputedStyle(e).overflowY:"",a=window.getComputedStyle?window.getComputedStyle(e).overflowX:"";if("auto"===t||"scroll"===t||"auto"===a||"scroll"===a)return e}}e=e.parentNode}return null}function Mt(e){for(var t=e;t;){var a=xt(t.parentNode);if(!a)break;var n=e.getBoundingClientRect(),r=a.getBoundingClientRect(),i=0,o=0;if(n.top<r.top+8?i=-(r.top-n.top+24):n.bottom>r.bottom-8&&(i=n.bottom-r.bottom+24),a.scrollWidth>a.clientWidth+2&&(n.left<r.left+8?o=-(r.left-n.left+24):n.right>r.right-8&&(o=n.right-r.right+24)),0!==o||0!==i)if(a.classList.contains("catalog-rail")&&0!==o);else St(a,0!==o?Math.max(0,a.scrollLeft+o):null,0!==i?Math.max(0,a.scrollTop+i):null,190);t=a}}function kt(e,t){if(e)if(ee.focus!==e){ee.focus&&ee.focus.classList.remove("is-focused"),ee.focus=e,e.classList.add("is-focused"),e._onFocus&&e._onFocus(),Lo();var a=n("home-tabs");if(a&&"home"===ee.screen){a.classList.add("is-expanded"),a.classList.remove("is-collapsed");var i=document.querySelector(".home-sidebar-bg");i&&(i.classList.add("is-on"),i.classList.remove("is-collapsed"));var l=n("screen-home");l&&l.classList.add("is-rail-open")}t||Mt(e),"player"!==ee.screen&&ta()}else t||Mt(e)}function _t(e){for(var t=e.querySelectorAll(".focusable"),a=0;a<t.length;a++)if(Ct(t[a]))return t[a];return null}var Lt,Tt,Et,Dt,It,At,Ot=(Lt=[],Tt=0,It=function(){for(var e=Lt.length;e--;){var t=Lt[e];if(t.el&&!Et(t.el)){if(t.onClose&&"function"==typeof t.onClose)try{t.onClose()}catch(e){}t.el=null,t.returnFocus=null,t.initialFocus=null,t.fallbackFocus=null,t.canClose=null,t.onClose=null,Lt.splice(e,1)}}},At=function(e,t){var a=e;if(a&&Dt(a))return kt(a),!0;if(t){var r="function"==typeof t?t():t;if(r&&Dt(r))return kt(r),!0}var i=function(){if(Lt.length>0){var e=Lt[Lt.length-1];if(e&&e.el&&Et(e.el))for(var t=e.el.querySelectorAll(".focusable"),a=0;a<t.length;a++)if(Dt(t[a]))return t[a]}var r=ee&&ee.screen?"screen-"+ee.screen:"",i=r?n(r)||document.getElementById(r):null;if(i){var o=_t(i);if(o)return o}var l=i||document.documentElement||document;if(l&&l.querySelectorAll)for(var s=l.querySelectorAll(".focusable"),c=0;c<s.length;c++)if(Dt(s[c]))return s[c];return null}();return!!i&&(kt(i),!0)},{open:function(e,t,a){if(!e||!t)return!1;It();for(var n=0;n<Lt.length;n++)if(Lt[n].id===e){Lt[n].el=t,a&&(a.onClose&&(Lt[n].onClose=a.onClose),a.initialFocus&&(Lt[n].initialFocus=a.initialFocus),a.returnFocus&&(Lt[n].returnFocus=a.returnFocus),a.fallbackFocus&&(Lt[n].fallbackFocus=a.fallbackFocus)),t.classList.contains("is-active")||t.classList.add("is-active");var r=a&&a.initialFocus?a.initialFocus:null;return r&&Dt(r)&&kt(r),!0}var i=null;a&&a.returnFocus?i=a.returnFocus:ee&&ee.focus&&Et(ee.focus)?i=ee.focus:document.activeElement&&Et(document.activeElement)&&(i=document.activeElement);var o={id:e,el:t,returnFocus:i,fallbackFocus:a&&a.fallbackFocus?a.fallbackFocus:null,canClose:a&&a.canClose?a.canClose:null,onClose:a&&a.onClose?a.onClose:null,initialFocus:a&&a.initialFocus?a.initialFocus:null};if(Lt.push(o),t.classList.add("is-active"),o.initialFocus&&Dt(o.initialFocus))kt(o.initialFocus);else for(var l=t.querySelectorAll(".focusable"),s=0;s<l.length;s++)if(Dt(l[s])){kt(l[s]);break}return!0},close:function(e,t){if(It(),0===Lt.length)return!1;var a=Lt[Lt.length-1];if(null!=e&&a.id!==e)return!1;if(a.canClose&&"function"==typeof a.canClose)try{if(!a.canClose())return!1}catch(e){}var n=Lt.pop();if(n.el&&n.el.classList.remove("is-active"),n.onClose&&"function"==typeof n.onClose)try{n.onClose()}catch(e){console.error("[DialogManager] error en onClose:",e)}var r=n.returnFocus,i=n.fallbackFocus;return n.el=null,n.returnFocus=null,n.initialFocus=null,n.fallbackFocus=null,n.canClose=null,n.onClose=null,t||At(r,i),!0},handleBack:function(){if(It(),0===Lt.length)return!1;var e=Date.now?Date.now():(new Date).getTime();return e-Tt<220||(Tt=e,this.close())},isOpen:function(e){if(!e)return Lt.length>0;for(var t=0;t<Lt.length;t++)if(Lt[t].id===e)return!0;return!1},getActiveDialog:function(){return Lt.length>0?Lt[Lt.length-1]:null},getStackCount:function(){return Lt.length},restoreFocus:At,isNavigable:Dt=function(e){if(!e||!Et(e))return!1;if(e.offsetWidth<1||e.offsetHeight<1||null===e.offsetParent)return!1;if(Lt.length>0){var t=Lt[Lt.length-1];if(t&&t.el)return function(e,t){if(!e||!t)return!1;for(var a=t;a;){if(a===e)return!0;a=a.parentNode}return!1}(t.el,e)}return Ct(e)},isConnected:Et=function(e){if(!e)return!1;for(var t=e;t;){if(t===document||t===document.documentElement)return!0;t=t.parentNode}return!1},reset:function(){for(;Lt.length>0;){var e=Lt.pop();e.el&&e.el.classList.remove("is-active"),e.el=null,e.returnFocus=null,e.initialFocus=null,e.fallbackFocus=null,e.canClose=null,e.onClose=null}Tt=0}});function Pt(e){if(ee.focus){if(!Ct(ee.focus)){var t=_t(document.getElementById("screen-"+ee.screen)||document);if(t)return void kt(t)}if(!ee.focus._onMove||!ee.focus._onMove(e)){for(var a="home"===ee.screen&&o(ee.focus,".home-page"),r="home"===ee.screen&&o(ee.focus,".home-tabs"),i=wt(),l=ee.focus.getBoundingClientRect(),s=l.left+l.width/2,c=l.top+l.height/2,d=null,u=1e9,p=0;p<i.length;p++){var f=i[p];if(f!==ee.focus&&(!a||!o(f,".home-tabs"))&&(!r||o(f,".home-tabs"))){var v,h,g,m=f.getBoundingClientRect(),y=m.left+m.width/2-s,b=m.top+m.height/2-c;if("left"===e){if(y>-4)continue;v=Math.max(0,l.left-m.right),h=Math.abs(b),g=m.bottom>l.top+2&&m.top<l.bottom-2}else if("right"===e){if(y<4)continue;v=Math.max(0,m.left-l.right),h=Math.abs(b),g=m.bottom>l.top+2&&m.top<l.bottom-2}else if("up"===e){if(b>-4)continue;v=Math.max(0,l.top-m.bottom),h=Math.abs(y),g=m.right>l.left+2&&m.left<l.right-2}else{if(b<4)continue;v=Math.max(0,m.top-l.bottom),h=Math.abs(y),g=m.right>l.left+2&&m.left<l.right-2}var C=v+2*h+(g?0:320);C<u&&(u=C,d=f)}}d?kt(d):("left"===e||"up"===e)&&n&&et[ee.tab]&&kt(et[ee.tab])}}else{var w=wt();w.length&&kt(w[0])}}function qt(e){"player"!==e&&(ee.channelsOpen||qe&&qe.classList.contains("is-active"))&&Ws();for(var t=document.querySelectorAll(".screen"),a=0;a<t.length;a++)t[a].classList.remove("is-active");var r=n("screen-"+e);if(r&&r.classList.add("is-active"),ee.screen=e,"player"!==e&&ee.episodeBrowserOpen&&Po(!0),"player"!==e&&ee.categoryPickerOpen&&Sl(!0),"player"!==e&&"detail"!==e){var i=n("screen-detail");i&&(i.style.backgroundImage="none",i.classList.remove("is-synopsis-open")),Li&&Qo(),_i&&ko();var o=n("screen-player");o&&(o.classList.remove("is-mini"),o.classList.remove("is-active")),ns(),qi++,Gi=[],ki&&(ki.innerHTML="")}ta()}window.DialogManager=Ot,void 0!==ee&&(ee.dialogManager=Ot);var Nt=0,Ft=0;function Rt(){var e=Date.now();if(!(e-Nt<250))if(Nt=e,"welcome"!==ee.screen)if(Li)Qo();else{if(ut)return void ir();if(ft)return void kl();if(ee.categoryPickerOpen)return Nt=Date.now(),void Sl();if("player"===ee.screen)return In?void On():gt?void es(!1):Pa?void ml():ee.episodeBrowserOpen?(Nt=Date.now(),void Po()):_i?void ko():void(ee.channelsOpen?Ws():ee.infobar?Xr():ee.vodInfobarVisible?Gr():function(){Xr(),Gr(),On();var e=ee.playerReturn;if(e&&"detail"===e.screen){var t=n("screen-player"),a=n("screen-detail");if(t&&(t.classList.add("is-mini"),t.classList.add("is-active")),a&&a.classList.add("is-active"),ee.screen="detail",Fe&&!Fe.paused)try{Fe.pause()}catch(e){}var r=!1;if(ee.detailNeedsRebuild&&ee.detail){ee.detailNeedsRebuild=!1,Yn(ee.detail),r=!0;var i=Se?Se.querySelector(".detail-season"):null;i&&kt(i)}else ee.detail&&Wo(ee.detail);if(!r)if(e.focus&&Ct(e.focus))kt(e.focus);else{var o=we?we.querySelector(".focusable"):null;o&&kt(o)}}else{ns();var l=n("screen-player");l&&(l.classList.remove("is-mini"),l.classList.remove("is-active")),e&&"search"===e.screen?(qt("search"),kt(e.focus)):(qt("home"),Zt(ee.tab,!1),e&&e.focus&&Ct(e.focus)?kt(e.focus):et[ee.tab]&&kt(et[ee.tab]))}}());if("detail"!==ee.screen){if("section"===ee.screen)return void Xn();if("search"===ee.screen){try{Ee&&Ee.blur&&Ee.blur()}catch(e){}try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}fr();var t=ee.searchReturn;if(ee.searchReturn=null,t&&"section"===t.screen)return qt("section"),void(t.focus&&Ct(t.focus)?kt(t.focus):n("screen-section")&&kt(n("screen-section").querySelector(".focusable")||n("screen-section")));qt("home");var a="number"==typeof ee.tab&&ee.tab>=0?ee.tab:0;Zt(a,!1);var r=et&&et[a]||et&&et[0]||_t(n("screen-home"));return void(r&&kt(r))}if("settings"===ee.screen){if(ee.focus&&function(e){for(;e&&e!==document&&e!==document.body;){if("settings-right"===e.id||e.classList&&(e.classList.contains("settings-right")||e.classList.contains("settings-panel")))return e;e=e.parentNode}return null}(ee.focus)){var i=document.querySelector(".settings-item.is-selected")||rt&&rt[0]||n("settings-menu")&&n("settings-menu").querySelector(".focusable")||null;if(i)return void kt(i)}return qt("home"),Zt(ee.tab,!1),void(et[ee.tab]&&kt(et[ee.tab]))}if("home"===ee.screen){if(0!==ee.tab)return Zt(0,!0),void(et[0]&&kt(et[0]));window.webOSTV&&window.webOSTV.platformBack?window.webOSTV.platformBack():window.PalmSystem&&window.PalmSystem.platformBack&&window.PalmSystem.platformBack()}}else{if(Ot&&Ot.isOpen("seasonPopup"))return void Ot.close("seasonPopup");if(tr){ar();var o=Se?Se.querySelector(".detail-season"):null;return void(o&&kt(o))}var l=n("screen-detail");if(l&&l.classList.contains("is-synopsis-open"))return void function(){var e=n("screen-detail");if(e){var t=!e.classList.contains("is-synopsis-open");e.classList.toggle("is-synopsis-open",t);var a=document.querySelector(".detail-more");a&&(a.textContent=t?"Menos":"Más")}}();l&&(l.style.backgroundImage="none",l.classList.remove("is-synopsis-open")),ns();var s=n("screen-player");s&&(s.classList.remove("is-mini"),s.classList.remove("is-active"));var c=ee.detailReturn;if(c&&"search"===c.screen)if(qt("search"),c.focus&&Ct(c.focus))kt(c.focus);else{var d=_t(Te)||n("search-suggestions")&&_t(n("search-suggestions"))||at&&at[0]||Ee;d&&kt(d)}else c&&"section"===c.screen?(qt("section"),kt(c.focus)):(qt("home"),Zt(ee.tab,!1),c&&c.focus&&Ct(c.focus)?kt(c.focus):et[ee.tab]&&kt(et[ee.tab]))}}else Ut()}function Bt(){ee.focus&&ee.focus._activate&&ee.focus._activate()}function Ht(e,t){e&&(e.onclick=function(a){return a&&a.preventDefault&&a.preventDefault(),a&&a.stopPropagation&&a.stopPropagation(),kt(e),t?t.call(e,a):e._activate&&e._activate(),!1})}function Vt(e){var t=e.keyCode||e.which,a=e.key||"",n=!0;if("welcome"===ee.screen)return Ut(),void(e.preventDefault&&e.preventDefault());if(window.DialogManager&&window.DialogManager.isOpen("urlKeyboard")){if(461===t||27===t||"Back"===a||"GoBack"===a||"Escape"===a)return Ft=Date.now(),Nt=Date.now()+250,vn(!1),void(e.preventDefault&&e.preventDefault());if(8===t||"Backspace"===a)return cn&&cn.length>0&&(cn=cn.slice(0,-1),pn()),void(e.preventDefault&&e.preventDefault());if(a&&1===a.length&&13!==t&&32!==t&&!e.ctrlKey&&!e.altKey&&!e.metaKey)return cn+=a,pn(),void(e.preventDefault&&e.preventDefault());if(32===t)return cn+=" ",pn(),void(e.preventDefault&&e.preventDefault())}if("search"===ee.screen&&document.activeElement===Ee&&27!==t&&461!==t&&38!==t&&40!==t)return;if("search"===ee.screen&&!e.ctrlKey&&!e.altKey&&!e.metaKey)if(8===t||"Backspace"===a){if(ee.searchQuery&&ee.searchQuery.length>0)return pr(ee.searchQuery.slice(0,-1)),void(e.preventDefault&&e.preventDefault())}else{if(a&&1===a.length&&13!==t&&32!==t)return pr(ee.searchQuery+a),void(e.preventDefault&&e.preventDefault());if(32===t&&(ee.focus===Ee||document.activeElement===Ee))return pr(ee.searchQuery+" "),void(e.preventDefault&&e.preventDefault());if(t>=48&&t<=57&&!a)return pr(ee.searchQuery+String.fromCharCode(t)),void(e.preventDefault&&e.preventDefault());if(t>=65&&t<=90&&!a)return pr(ee.searchQuery+String.fromCharCode(t)),void(e.preventDefault&&e.preventDefault())}if("search"===ee.screen&&(461===t||27===t||8===t||"Back"===a||"GoBack"===a||"Escape"===a)){Nt=Date.now()+350,Ft=Date.now(),e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation();try{Ee&&Ee.blur&&Ee.blur()}catch(e){}try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}fr();var r=ee.searchReturn;if(ee.searchReturn=null,r&&"section"===r.screen){qt("section");var i=r.focus||t("screen-section")&&t("screen-section").querySelector(".section-sidebar-btn");return void(i&&kt(i))}return qt("home"),Zt(l="number"==typeof ee.tab&&ee.tab>=0?ee.tab:0,!1),void((s=et&&et[l]||et&&et[0]||_t(t("screen-home")))&&kt(s))}if("settings"===ee.screen&&(461===t||27===t||8===t||"Back"===a||"GoBack"===a||"Escape"===a)){var l,s;if(Ft=Date.now(),Ot&&Ot.isOpen())if(Nt=Date.now()+250,Ot.handleBack())return e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation());if(ee.focus&&function(e){for(;e&&e!==document&&e!==document.body;){if("settings-right"===e.id||e.classList&&(e.classList.contains("settings-right")||e.classList.contains("settings-panel")))return e;e=e.parentNode}return null}(ee.focus)){e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation(),Nt=Date.now()+250,Ft=Date.now();var c=document.querySelector(".settings-item.is-selected")||rt&&rt[0]||t("settings-menu")&&t("settings-menu").querySelector(".focusable")||null;if(c)return void kt(c)}return e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation(),Nt=Date.now()+250,Ft=Date.now(),qt("home"),Zt(l="number"==typeof ee.tab&&ee.tab>=0?ee.tab:0,!1),void((s=et&&et[l]||et&&et[0]||_t(t("screen-home")))&&kt(s))}if(461===t||27===t||8===t||"Back"===a||"GoBack"===a||"Escape"===a){if(Ft=Date.now(),Ot&&Ot.isOpen())if(Nt=Date.now()+250,Ot.handleBack())return e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation());return La?(Nt=Date.now(),sn(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ee.categoryPickerOpen?(Sl(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ee.episodeBrowserOpen?(Po(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ut?(Nt=Date.now()+350,ir(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ft?(kl(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):Ta?(Nt=Date.now(),Ia||Za(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):Li?(Nt=Date.now(),Qo(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):_i?(Nt=Date.now(),ko(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):(Rt(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation()))}if(La)return 37===t?Pt("left"):38===t?Pt("up"):39===t?Pt("right"):40===t?Pt("down"):13===t||32===t?Bt():n=!1,void(n&&e.preventDefault&&e.preventDefault());if(ee.categoryPickerOpen)return 37===t?Pt("left"):38===t?Pt("up"):39===t?Pt("right"):40===t?Pt("down"):13===t||32===t?Bt():n=!1,void(n&&e.preventDefault&&e.preventDefault());if(ee.episodeBrowserOpen)37===t?Pt("left"):38===t?Pt("up"):39===t?Pt("right"):40===t?Pt("down"):13===t||32===t?Bt():n=!1,n&&e.preventDefault&&e.preventDefault();else{if(405===t||"ColorF2Yellow"===a||"Yellow"===a){if(ee.focus&&void 0!==ee.focus._channel)return Na(ee.focus._channel,ee.focus),void(e.preventDefault&&e.preventDefault());if("player"===ee.screen&&"live"===ee.playerMode)return Na(ee.channel,null),void(e.preventDefault&&e.preventDefault())}if((406===t||"ColorF3Blue"===a||"Blue"===a||457===t||"Info"===a)&&"player"===ee.screen)return qn(),void(e.preventDefault&&e.preventDefault());var d=427===t||33===t||"ChannelUp"===a||"PageUp"===a;if(d||(428===t||34===t||"ChannelDown"===a||"PageDown"===a))if("player"===ee.screen&&"live"===ee.playerMode||"home"===ee.screen&&0===ee.tab)return function(e){var t=Ka();if(!t||!t.length){t=[];for(var a=0;a<J.length;a++)t.push(a)}if(!t.length)return;var n=t.indexOf(ee.channel);-1===n&&(n=0);var r=(n+e+t.length)%t.length,i=t[r];if(Ja(i,!0),"home"===ee.screen&&0===ee.tab){var o=tt.filter(function(e){return e._channel===i})[0];o&&(kt(o),Ga())}}(d?1:-1),void(e.preventDefault&&e.preventDefault());var u=415===t||"MediaPlay"===a||"Play"===a,p=19===t||"MediaPause"===a||"Pause"===a,f=10252===t||"MediaPlayPause"===a,v=417===t||"MediaFastForward"===a||"FastForward"===a,h=412===t||"MediaRewind"===a||"Rewind"===a,g=413===t||"MediaStop"===a||"Stop"===a;if("player"===ee.screen){if(u)return Ss=!1,Fe&&Fe.paused&&(Ul(),Vr("none"),Wr()),void(e.preventDefault&&e.preventDefault());if(p){if(Fe&&!Fe.paused){Ss=!0;try{Fe.pause()}catch(e){}Vr("pause"),Wr()}return void(e.preventDefault&&e.preventDefault())}if(f)return zr(),void(e.preventDefault&&e.preventDefault());if(v)return Ur(15),void(e.preventDefault&&e.preventDefault());if(h)return Ur(-15),void(e.preventDefault&&e.preventDefault());if(g)return Rt(),void(e.preventDefault&&e.preventDefault())}var m=457===t||93===t||467===t||"Menu"===a||"ContextMenu"===a;if("player"===ee.screen&&m)return Li?Qo():_i?ko():Mo(),void(e.preventDefault&&e.preventDefault());if("player"===ee.screen&&(37===t||38===t||39===t||40===t)){if(Li)return 37===t?Pt("left"):38===t?Pt("up"):39===t?Pt("right"):40===t&&Pt("down"),void(e.preventDefault&&e.preventDefault());if(_i)return xo(),37===t?Pt("left"):38===t?Pt("up"):39===t?Pt("right"):40===t&&Pt("down"),void(e.preventDefault&&e.preventDefault());if("vod"===ee.playerMode){if(ee.focus===$e&&gt){if(37===t)return as(-1),void(e.preventDefault&&e.preventDefault());if(39===t)return as(1),void(e.preventDefault&&e.preventDefault());if(38===t||40===t)return es(!1),void(e.preventDefault&&e.preventDefault())}if(37===t)return Ur(-10),void(e.preventDefault&&e.preventDefault());if(39===t)return Ur(10),void(e.preventDefault&&e.preventDefault());if(40===t)return Mo(),void(e.preventDefault&&e.preventDefault());if(38===t)return ts(),void(e.preventDefault&&e.preventDefault())}else{var y=ee.focus&&o(ee.focus,".player-channels");if(ee.channelsOpen||y){var b=ee.focus&&ee.focus.classList&&ee.focus.classList.contains("pc-toolbar-btn"),C=ee.focus&&ee.focus.classList&&ee.focus.classList.contains("pc-channel-fav"),w=ee.focus&&ee.focus.classList&&ee.focus.classList.contains("pc-row"),S=ee.focus&&ee.focus.classList&&(ee.focus.classList.contains("pc-search-input")||ee.focus.classList.contains("pc-search-clear"));if(b||C||w||S){var x=37===t?"left":38===t?"up":39===t?"right":"down";return ee.focus._onMove&&ee.focus._onMove(x),void(e.preventDefault&&e.preventDefault())}if(ee.focus&&ee.focus.classList&&ee.focus.classList.contains("pc-cat-pill"))return 37===t?Pt("left"):38===t?Pt("up"):39===t?Pt("right"):40===t&&Pt("down"),void(e.preventDefault&&e.preventDefault());if(38===t){var M=Ka(),k=ee.focus&&void 0!==ee.focus._channel?ee.focus._channel:ee.channel,_=M.indexOf(k),L=qe&&qe.querySelector(".pc-btn-search");return _>0?Ml(M[_-1]):L?kt(L):Ml(M[0]),void(e.preventDefault&&e.preventDefault())}if(40===t){k=ee.focus&&void 0!==ee.focus._channel?ee.focus._channel:ee.channel;var T=(M=Ka()).indexOf(k);return T>=0&&T<M.length-1&&Ml(M[T+1]),void(e.preventDefault&&e.preventDefault())}if(39===t)return Ws(),void(e.preventDefault&&e.preventDefault())}else{if(38===t)return ee.channel>0?Ja(ee.channel-1,!1):J.length&&Ja(J.length-1,!1),Wr(),void(e.preventDefault&&e.preventDefault());if(40===t)return ee.channel<J.length-1?Ja(ee.channel+1,!1):J.length&&Ja(0,!1),Wr(),void(e.preventDefault&&e.preventDefault());if(37===t)return js(),void(e.preventDefault&&e.preventDefault());ee.infobar?jr():Wr()}}}if(37===t)Pt("left");else if(38===t)Pt("up");else if(39===t)Pt("right");else if(40===t)Pt("down");else if(13===t||32===t){if(ee.episodeBrowserOpen)return void Bt();Li?Bt():_i?(xo(),Bt()):"player"===ee.screen&&"vod"===ee.playerMode&&ee.focus===$e&&gt?es(!0):"player"===ee.screen&&ee.streamError&&Fe&&Fe.src&&!o(ee.focus,".player-channels")?(Ul(),ee.streamError="",rs("")):"player"===ee.screen&&"vod"===ee.playerMode?zr():Bt()}else n=!1;n&&e.preventDefault&&e.preventDefault()}}function Ut(){bt&&(clearTimeout(bt),bt=null),yt&&(clearInterval(yt),yt=null);var e=n("screen-welcome"),t=n("screen-home");try{Ye||Qt()}catch(e){console.error("buildHome error:",e)}try{qt("home")}catch(a){console.error("showScreen error:",a),e&&e.classList.remove("is-active"),t&&t.classList.add("is-active"),ee.screen="home"}e&&e.classList.contains("is-active")&&e.classList.remove("is-active"),t&&!t.classList.contains("is-active")&&(t.classList.add("is-active"),ee.screen="home");try{Zt(0,!1)}catch(e){console.error("selectTab error:",e)}try{var a=void 0!==et&&et&&et[0]?et[0]:me;a&&kt(a)}catch(e){console.error("setFocus error:",e)}try{var r=n("home-tabs");r&&(r.classList.add("is-expanded"),r.classList.remove("is-collapsed"));var i=document.querySelector(".home-sidebar-bg");i&&(i.classList.add("is-on"),i.classList.remove("is-collapsed"));var o=n("screen-home");o&&o.classList.add("is-rail-open")}catch(e){}}function zt(e){if(!e)return"";var t=String(e).toLowerCase();return t.normalize&&(t=t.normalize("NFD").replace(/[\u0300-\u036f]/g,"")),t=(t=(t=(t=t.replace(/[\(\[\{][^\)\]\}]*[\)\]\}]/g," ")).replace(/\b(?:temp(?:orada)?|season|t|s|part(?:e)?|vol(?:umen)?|cap(?:itulo)?)\s*[-_.]?\s*\d+\b.*$/i,"")).replace(/\b(?:latino|castellano|sub(?:titulado)?|dual|audio|hd|4k|1080p|720p)\b.*$/i,"")).replace(/[^a-z0-9]+/g," ").trim()}function jt(e,t,a){if(t=t||6,!e||!e.length)return[];for(var n=[],r=0;r<e.length;r++){var i=e[r];i&&i.id&&(i.landscape||i.backdrop||i.poster)&&n.push(i)}n.length||(n=e.slice());for(var o=n[0]&&n[0].row?String(n[0].row).toLowerCase():"",l=[],s=0;s<n.length;s++){var c=String(n[s].row||"").trim().toLowerCase();c&&-1===l.indexOf(c)&&l.push(c)}if(!(a&&!1===a.preferNewReleases))for(var d=0;d<l.length;d++)if(/estreno|teatral|cartelera|novedad|^2026$|^2025$/.test(l[d])){o=l[d];break}for(var u=[],p=[],f=0;f<n.length;f++){var v=n[f],h=String(v.row||"").toLowerCase();if(o&&h===o)u.push(v);else{var g=0;/top|clasificad/i.test(h)&&(g+=140),/estreno|teatral|cartelera|novedad/i.test(h)&&(g+=120),(/2026/.test(h)||"2026"===String(v.year))&&(g+=90),(/2025/.test(h)||"2025"===String(v.year))&&(g+=60),/netflix|hbo|disney|prime|apple|paramount/i.test(h)&&(g+=40),g+=6*(parseFloat(v.score)||0);var m=parseInt(v.year,10)||0;m>2e3&&(g+=2*(m-2e3)),p.push({item:v,score:g})}}p.sort(function(e,t){return t.score-e.score});for(var y=u.slice(),b=0;b<p.length;b++)y.push(p[b].item);for(var C=[],w={},S=0;S<y.length;S++){var x=y[S],M=zt(x.title||x.name||x.alias);if(M&&!w[M]&&(w[M]=!0,C.push(x),C.length>=24))break}for(var k=[],_={},L={},T=function(e){if(!e||!e.id||L[e.id])return!1;var t=zt(e.title||e.name||e.alias);return(!t||!_[t])&&(t&&(_[t]=!0),L[e.id]=!0,k.push(e),!0)},E=0;E<C.length&&k.length<t;E++)T(C[E]);if(k.length<t)for(var D=0;D<C.length&&k.length<t;D++)T(C[D]);if(k.length<t)for(var I=0;I<e.length&&k.length<t;I++)T(e[I]);return k.length?k:e.slice(0,t)}var Wt=[function(e){ge=a("div","live-main"),(Sa=document.createElement("video")).className="live-preview-video",Sa.preload="auto",Sa.muted=!1,Sa.volume=1,Sa.autoplay=!0,Sa.removeAttribute("muted"),Sa.setAttribute("playsinline",""),Sa.setAttribute("webkit-playsinline",""),ge.appendChild(Sa),ge.appendChild(a("div","live-frame")),ge.appendChild(a("div","live-logo")),xa=a("div","live-preview-status"),ge.appendChild(xa),e.appendChild(ge);var t=a("div","live-info");(he=a("div","live-channel")).style.right="112.5px",t.appendChild(he);var n=a("div","live-fullscreen focusable");n._activate=function(){ps("live"),Ws()},n._onMove=function(e){if("down"===e){var t=document.querySelector(".live-fast .fast-btn");return!!t&&(kt(t),!0)}if("right"===e){var a=tt.filter(function(e){return e._channel===ee.channel})[0]||tt[0];return!!a&&(kt(a),!0)}return"up"===e&&(!!et[0]&&(kt(et[0]),!0))},Ht(n),t.appendChild(n),ge.appendChild(t);var r=a("div","live-arrow-up"),i=a("div","live-arrow-down");function _xpScrollChannels(e){try{var t=ye;if(!t)return;var a=Math.max(0,t.scrollHeight-t.clientHeight),n=Math.max(96,Math.round(t.clientHeight*.8)),r=Math.max(0,Math.min(a,(t.scrollTop||0)+e*n));St(t,null,r,220)}catch(e){}}function _xpLiveArrow(e,t){e.setAttribute("role","button"),e.setAttribute("tabindex","0"),e.setAttribute("aria-label",t<0?"Subir canales":"Bajar canales"),e.setAttribute("title",t<0?"Subir canales":"Bajar canales"),e.addEventListener("click",function(e){e.preventDefault(),e.stopPropagation(),_xpScrollChannels(t)}),e.addEventListener("keydown",function(e){13!==e.keyCode&&32!==e.keyCode||(e.preventDefault(),e.stopPropagation(),_xpScrollChannels(t))})}_xpLiveArrow(r,-1),_xpLiveArrow(i,1),e.appendChild(r),e.appendChild(i),function(){var t=a("div","live-fast"),n=a("button","fast-btn f-srch focusable"),r=a("button","fast-btn f-fav focusable"),i=a("button","fast-btn f-all focusable"),o=a("button","fast-btn f-cat focusable");n.setAttribute("aria-label","Buscar canal"),r.setAttribute("aria-label","Canales favoritos"),i.setAttribute("aria-label","Todos los canales"),o.setAttribute("aria-label","Categorías de canales"),n.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 19l8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><span>Buscar</span>',r.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l4 8 9 1-6.5 6 1.7 9L16 22.5 7.8 27l1.7-9L3 12l9-1z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg><span>Favoritos</span>',i.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 16h18M16 7v18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>Todos</span>',o.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 8h22M5 16h22M5 24h22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="11" cy="8" r="3" fill="currentColor"/><circle cx="22" cy="16" r="3" fill="currentColor"/><circle cx="15" cy="24" r="3" fill="currentColor"/></svg><span>Categorías</span>',r.classList.toggle("is-active",Aa),n._activate=function(){ps("live"),js(),yl(n)},r._activate=function(){__xSetFav(!Aa),Qa(Aa?"Mostrando canales favoritos":"Mostrando todos los canales"),kt(r)},i._activate=function(){Ba(i)},o._activate=function(){wl(o)},n._onMove=function(e){if("right"===e)return kt(r),!0;if("up"===e){var t=document.querySelector(".live-info .live-fullscreen");return t?(kt(t),!0):(!et[0]||kt(et[0]),!0)}if("left"===e)return!0;if("down"===e){var a=tt.filter(function(e){return e._channel===ee.channel})[0];return a?kt(a):tt[0]&&kt(tt[0]),!0}return!1},r._onMove=function(e){if("left"===e)return kt(n),!0;if("right"===e)return kt(i),!0;if("up"===e){var t=document.querySelector(".live-info .live-fullscreen");return t?(kt(t),!0):(!et[0]||kt(et[0]),!0)}if("down"===e){var a=tt.filter(function(e){return e._channel===ee.channel})[0];return a?kt(a):tt[0]&&kt(tt[0]),!0}return!1},i._onMove=function(e){if("left"===e)return kt(r),!0;if("right"===e)return kt(o),!0;if("up"===e){var t=document.querySelector(".live-info .live-fullscreen");return t?(kt(t),!0):(!et[0]||kt(et[0]),!0)}if("down"===e){var a=tt.filter(function(e){return e._channel===ee.channel})[0];return a?kt(a):tt[0]&&kt(tt[0]),!0}return!1},o._onMove=function(e){if("left"===e)return kt(i),!0;if("right"===e){var t=tt.filter(function(e){return e._channel===ee.channel})[0]||tt[0];return!t||kt(t),!0}if("up"===e){var a=document.querySelector(".live-info .live-fullscreen");return a?(kt(a),!0):(!et[0]||kt(et[0]),!0)}if("down"===e){var n=tt.filter(function(e){return e._channel===ee.channel})[0];return n?kt(n):tt[0]&&kt(tt[0]),!0}return!1},Ht(n),Ht(r),Ht(i),Ht(o),t.appendChild(n),t.appendChild(r),t.appendChild(i),t.appendChild(o),e.appendChild(t)}(),ye=a("div","live-list scrollable"),e.appendChild(ye),$a(!1),Xa(),(me=a("div","live-focus focusable"))._onMove=function(e){if("up"===e)return!(t=document.querySelector(".live-fast .f-srch"))||kt(t),!0;if("down"===e){ee.channel<J.length-1&&Ja(ee.channel+1);var t=tt.filter(function(e){return e._channel===ee.channel})[0];return t&&kt(t),!0}if("right"===e){var a=tt.filter(function(e){return e._channel===ee.channel})[0];return a?kt(a):tt.length&&kt(tt[0]),!0}return"left"===e&&(et[0]&&kt(et[0]),!0)},me._activate=function(){ps("live")},e.appendChild(me)},function(e){var t=Tn("destacado"),a=jt(t,10),n=a.slice(0,6),r=!(!n[0]||!n[0]._portal);Cn(e,n,{titles:r,dots:r?4:0,shade:r,pool:a});var i=t.filter(function(e){for(var t=0;t<n.length;t++)if(n[t]&&n[t].id===e.id)return!1;return!0});i.length&&$n(e,i,860,{sectionTitle:"Destacados",popularTitle:"Títulos más vistos",bentoItems:n,fallbackRow:"Títulos destacados"})},function(e){var t=Tn("pelicula"),a=jt(t,10),n=a.slice(0,6),r=!(!n[0]||!n[0]._portal);Cn(e,n,{titles:r,dots:r?4:0,shade:r,pool:a});var i=t.filter(function(e){for(var t=0;t<n.length;t++)if(n[t]&&n[t].id===e.id)return!1;return!0});i.length&&$n(e,i,860,{sectionTitle:"Películas",popularTitle:"Películas más populares",bentoItems:n,fallbackRow:"Más películas"})},function(e){var t=Tn("serie"),a=jt(t,10),n=a.slice(0,6),r=!(!n[0]||!n[0]._portal);Cn(e,n,{titles:r,dots:r?3:2,shade:r,pool:a});var i=t.filter(function(e){for(var t=0;t<n.length;t++)if(n[t]&&n[t].id===e.id)return!1;return!0});i.length&&$n(e,i,860,{sectionTitle:"Series",popularTitle:"Series más populares",bentoItems:n,fallbackRow:"Más series"})},function(e){var t=Tn("infantil"),a=jt(t,10,{preferNewReleases:!1}),n=a.slice(0,6),r=!(!n[0]||!n[0]._portal);Cn(e,n,{titles:r,dots:r?3:2,shade:r,pool:a});var i=t.filter(function(e){for(var t=0;t<n.length;t++)if(n[t]&&n[t].id===e.id)return!1;return!0});i.length&&$n(e,i,860,{sectionTitle:"Infantil",popularTitle:"Contenido infantil popular",bentoItems:n,fallbackRow:"Más infantil"})},function(e){var t=Tn("anime"),a=jt(t,10,{preferNewReleases:!1}),n=a.slice(0,6),r=!(!n[0]||!n[0]._portal);Cn(e,n,{titles:r,dots:r?3:2,shade:r,pool:a});var i=t.filter(function(e){for(var t=0;t<n.length;t++)if(n[t]&&n[t].id===e.id)return!1;return!0});i.length&&$n(e,i,860,{sectionTitle:"Anime",popularTitle:"Anime más popular",bentoItems:n,fallbackRow:"Anime y animación"})},function(e){var t=Tn("novela");if(t.length){var n=jt(t,10),r=n.slice(0,6),o=!(!r[0]||!r[0]._portal);Cn(e,r,{titles:o,dots:o?3:2,shade:o,pool:n});var l=t.filter(function(e){for(var t=0;t<r.length;t++)if(r[t]&&r[t].id===e.id)return!1;return!0});l.length&&$n(e,l,860,{sectionTitle:"Novelas",popularTitle:"Novelas y Dramas más populares",bentoItems:r,fallbackRow:"Más telenovelas y dramas"})}else{var s=a("div","catalog-empty","No se encontraron novelas en el catálogo actual.");i(s,192,170,1500,80),e.appendChild(s)}}],Xt={},$t=null,Gt=null;function Jt(e){Gt&&(clearTimeout(Gt),Gt=null);for(var t=0;t<et.length;t++)et[t].classList.toggle("is-selected",t===e);Q[e]&&Q[e].action||(Gt=setTimeout(function(){Gt=null,Zt(e,!1)},260))}function Kt(e){!Xt[e]&&Ze[e]&&Wt[e]&&(Xt[e]=!0,Wt[e](Ze[e]))}function Qt(){Ye=!0,fe=n("home-pages"),ve=n("home-notify"),r(fe),Ze=[],Xt={};for(var e=0;e<Wt.length;e++){var t=a("div","home-page scrollable"+(e?" home-page-grid":""));0===e&&t.classList.add("is-current"),fe.appendChild(t),Ze.push(t)}Kt(Q[ee.tab]&&Q[ee.tab].page>=0?Q[ee.tab].page:0),function(){var e=n("home-tabs");r(e),e.classList.add("scrollable"),e.classList.add("is-expanded"),et=[];var t=a("div","tabs-brand"),i=a("div","tabs-mark"),o=a("img","tabs-mark-img"),l=a("div","tabs-brand-text");o.src="images/logo-mark.png",o.alt="Xuper",i.appendChild(o),l.appendChild(a("div","tabs-word","XUPER PORT WEBOS")),l.appendChild(a("div","tabs-tag","Por CristiancoDEV")),t.appendChild(i),t.appendChild(l),e.appendChild(t);for(var s=0;s<Q.length;s++){0===s&&e.appendChild(a("div","tabs-group","En vivo")),"thumb"===Q[s].icon&&e.appendChild(a("div","tabs-group","Explorar")),"history"===Q[s].action&&e.appendChild(a("div","tabs-group","Tu biblioteca"));var c=a("div","tab-item focusable");c.appendChild(a("div","tab-pill"));var d=a("div","tab-icon");d.innerHTML=K[Q[s].icon]||"",c.appendChild(d);var u=a("div","tab-title",Q[s].label);c.appendChild(u),c._tab=s,c._activate=function(e){return function(){if("pluto"===Q[e].action){if(xpSourceActive&&et[e]&&et[e].classList.contains("xp-source-tab")){xpRestoreTv();var _pr=xpSourceReturnTab;xpSourceReturnTab=null;if(null!=_pr){Zt(_pr,!1);et[_pr]&&kt(et[_pr])}return}return void xpOpenPluto(et[e])}if("plex"===Q[e].action){if(xpSourceActive&&et[e]&&et[e].classList.contains("xp-source-tab")){xpRestoreTv();var _px=xpSourceReturnTab;xpSourceReturnTab=null;if(null!=_px){Zt(_px,!1);et[_px]&&kt(et[_px])}return}return void xpOpenPlex(et[e])}if("freetv"===Q[e].action)return void xpOpenFreeTv();if("history"===Q[e].action)return it="history",br(),void Cr(1,!0);if(xpSourceActive){xpRestoreTv();xpSourceReturnTab=null}if(ee.tab!==e&&Zt(e,!1),0===e){var t=tt.filter(function(e){return e._channel===ee.channel})[0];t?kt(t):tt.length?kt(tt[0]):me&&kt(me)}else if(Q[e].page>=0){var a=_t(Ze[Q[e].page]);a&&kt(a)}}}(s),c._onMove=function(e){return function(t){if("left"===t)return!(e>0&&et[e-1])||(kt(et[e-1]),!0);if("right"===t){if(e<et.length-1&&et[e+1])return kt(et[e+1]),!0;var a=ve?ve.querySelector(".notify-item"):null;return!a||(kt(a),!0)}if("down"===t){if("pluto"===Q[e].action){if(xpSourceActive&&et[e]&&et[e].classList.contains("xp-source-tab")){xpRestoreTv();var _qpr=xpSourceReturnTab;xpSourceReturnTab=null;if(null!=_qpr){Zt(_qpr,!1);et[_qpr]&&kt(et[_qpr])}return!0}return xpOpenPluto(et[e]),!0}if("plex"===Q[e].action){if(xpSourceActive&&et[e]&&et[e].classList.contains("xp-source-tab")){xpRestoreTv();var _qpx=xpSourceReturnTab;xpSourceReturnTab=null;if(null!=_qpx){Zt(_qpx,!1);et[_qpx]&&kt(et[_qpx])}return!0}return xpOpenPlex(et[e]),!0}if("freetv"===Q[e].action)return xpOpenFreeTv(),!0;if("history"===Q[e].action)return it="history",br(),Cr(1,!0),!0;if(xpSourceActive){xpRestoreTv();xpSourceReturnTab=null}if(ee.tab!==e&&Zt(e,!1),0===e){var n=tt.filter(function(e){return e._channel===ee.channel})[0];n?kt(n):tt.length?kt(tt[0]):me&&kt(me)}else if(Q[e].page>=0){var r=_t(Ze[Q[e].page]);r&&kt(r)}return!0}return"up"===t}}(s),e.appendChild(c),et.push(c)}}(),function(){r(ve);for(var e=[{cls:"search",svg:'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="14" cy="14" r="8.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M20.5 20.5L28 28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',label:"Buscar"},{cls:"filter",svg:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 9h22M5 16h22M5 23h22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="11" cy="9" r="3.2" fill="currentColor"/><circle cx="22" cy="16" r="3.2" fill="currentColor"/><circle cx="15" cy="23" r="3.2" fill="currentColor"/></svg>',label:"Filtrar catálogo"},{cls:"history",svg:'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M16 9v7l5 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',label:"Historial"},{cls:"favorite",svg:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l4 8 9 1-6.5 6 1.7 9L16 22.5 7.8 27l1.7-9L3 12l9-1z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>',label:"Favoritos"},{cls:"allchannels",svg:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 8h22M5 16h22M5 24h22" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',label:"Todos los canales"},{cls:"catalogall",svg:'<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="5" y="5" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="18" y="5" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="5" y="18" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="18" y="18" width="9" height="9" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>',label:"Catálogo IPTV"},{cls:"personal",svg:'<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',label:"Opciones"}],t=0;t<e.length;t++){var n=e[t],i=a("div","notify-item focusable "+n.cls+(n.small?" is-small":"")),o=a("div","n-normal");o.innerHTML=n.svg||"",n.label&&i.setAttribute("aria-label",n.label),i.appendChild(o),"personal"===n.cls?i._activate=function(){br()}:"search"===n.cls?i._activate=function(){sr()}:"pluto"===n.cls?i._activate=function(){xpOpenPluto()}:"history"===n.cls?i._activate=function(){it="history",br(),Cr(1,!0)}:"favorite"===n.cls?i._activate=function(){__xSetFav(!Aa),Qa(Aa?"Mostrando canales favoritos":"Mostrando todos los canales")}:"allchannels"===n.cls?i._activate=function(){Ba()}:"catalogall"===n.cls?i._activate=function(){xpOpenIptvCatalog()}:i._activate=function(){lr(i)},i._onMove=function(e){return function(t){if("left"===t){if(e>0)return kt(ve.querySelectorAll(".notify-item")[e-1]),!0;if(et&&et.length){var a=et.length-1;return kt(et[a]),ee.tab!==a&&Jt(a),!0}return!0}if("right"===t)return!(e<7)||(kt(ve.querySelectorAll(".notify-item")[e+1]),!0);if("down"===t){if(0===ee.tab){var n=document.querySelector(".live-fast .f-srch");if(n)return kt(n),!0;var r=tt.filter(function(e){return e._channel===ee.channel})[0]||tt[0];return!r||(kt(r),!0)}if(Q[ee.tab]&&Q[ee.tab].page>=0){var i=_t(Ze[Q[ee.tab].page]);if(i)return kt(i),!0}return!0}return"up"===t}}(t),ve.appendChild(i)}var l=a("div","notify-divider");ve.appendChild(l);var s=a("div","notify-wifi");s.innerHTML='<svg viewBox="0 0 30 22"><path d="M15 19.5a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2z" fill="currentColor"/><path d="M8.4 12.2a9.6 9.6 0 0 1 13.2 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4.2 7.6a15.6 15.6 0 0 1 21.6 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',ve.appendChild(s);var c=a("div","notify-time");c.id="notify-time",ve.appendChild(c),Yt(),$t&&clearInterval($t),$t=setInterval(Yt,3e4)}();try{xpSyncAdultTab()}catch(e){}}function Yt(){var e=n("notify-time");if(e){var t=new Date,a=t.getHours(),r=a>=12?"PM":"AM";0==(a%=12)&&(a=12);var i=t.getMinutes();e.textContent=a+":"+s(i)+" "+r}}function Zt(e,t){(ee.channelsOpen||qe&&qe.classList.contains("is-active"))&&Ws();var a=Q[e];if(a&&!a.action){var n=Q[ee.tab]?Q[ee.tab].page:a.page;ee.tab=e;for(var r=0;r<et.length;r++)et[r].classList.toggle("is-selected",r===e);for(var i=1;i<Ze.length;i++)if(i!==a.page&&Ze[i])for(var o=Ze[i].querySelectorAll("img[src]"),l=0;l<o.length;l++)o[l].removeAttribute("src");a.page>=0&&Kt(a.page),0===a.page?Va(J[ee.channel]):Ha();for(var s=0;s<Ze.length;s++)Ze[s].classList.remove("is-entering","from-left","from-right"),Ze[s].classList.toggle("is-current",s===a.page);if(a.page!==n&&Ze[a.page]){var c=Ze[a.page];c.classList.add("is-entering",a.page>n?"from-right":"from-left"),setTimeout(function(){c.classList.remove("is-entering","from-left","from-right")},180)}if(t)if(0===a.page){var d=tt.filter(function(e){return e._channel===ee.channel})[0];d?kt(d):tt.length?kt(tt[0]):me&&kt(me)}else{var u=_t(Ze[a.page]);u&&kt(u)}ta(160)}}window.switchTab=Zt;var ea=null;function ta(e){var t="number"==typeof e?e:80;ea&&clearTimeout(ea),ea=setTimeout(function(){ea=null,function(){if("player"!==ee.screen){var e=null;if(e="home"===ee.screen?document.querySelector(".home-page.is-current"):"detail"===ee.screen?n("screen-detail"):"search"===ee.screen?n("screen-search"):"section"===ee.screen?n("screen-section"):document.querySelector(".screen.is-active")||document){var t=window.innerWidth||1920,a=window.innerHeight||1080,r=function(e){e&&!e.hasAttribute("src")&&(e.style.display="",e.src=e.getAttribute("data-poster-src"))},i=function(e){e&&e.hasAttribute("src")&&e.removeAttribute("src")},l=e.querySelectorAll(".catalog-rail");if(l&&l.length){var s=e.scrollTop||0,c=e.querySelectorAll(".bento img[data-poster-src]");if(s<900)for(var d=0;d<c.length;d++)r(c[d]);else for(var u=0;u<c.length;u++)i(c[u]);for(var p=0;p<l.length;p++){var f=l[p],v=f.getBoundingClientRect();if(v.bottom<-500||v.top>a+800)for(var h=f.querySelectorAll("img[src]"),g=0;g<h.length;g++)i(h[g]);else if(!(v.bottom<-80||v.top>a+160))for(var m=f.querySelectorAll("img[data-poster-src]"),y=f.scrollLeft||0,b=0;b<m.length;b++){var C=m[b],w=C.parentElement,S=w&&w.offsetLeft||0;na(S,y,t)?r(C):ra(S,y,t)&&i(C)}}}else for(var x=e.querySelectorAll("img[data-poster-src]"),M=0;M<x.length;M++){var k=x[M],_=o(k,".poster, .bento"),L=_&&_.classList.contains("bento"),T=_&&_.getBoundingClientRect?_.getBoundingClientRect():null;L||T&&T.bottom>-80&&T.top<a+180&&T.right>-80&&T.left<t+180?r(k):T&&(T.bottom<-400||T.top>a+600||T.right<-400||T.left>t+600)&&i(k)}}}}()},t)}function aa(e){return 2*(e>0?e:1280)+200}function na(e,t,a){var n=e||0,r=t||0;return n+264>=r-80&&n<=r+aa(a)}function ra(e,t,a){var n=e||0,r=t||0;return n+264<r-400||n>r+aa(a)+400}function ia(e,t){if(e&&!e.querySelector(".p-fallback")){var n=String(t&&(t.title||t.name||t.alias)||"Contenido");e.classList.add("is-no-poster"),e.setAttribute("aria-label",n);var r=a("div","p-fallback");r.appendChild(a("div","p-shade")),r.appendChild(a("div","p-fallback-label","Imagen no disponible")),r.appendChild(a("div","p-title",n)),e.appendChild(r)}}function oa(e,t,n,r,o,l){var s=a("div","poster focusable"+((l=l||{}).gold?" gold":"")+(l.type3?" type3":""));if(i(s,t,n,r,o),e&&e.poster){var c=a("img","p-img");c.setAttribute("data-poster-src",e.poster),c.onerror=function(){if(this.src&&0===this.src.indexOf("https://")&&!this._httpFallback)return this._httpFallback=!0,void(this.src=this.src.replace("https://","http://"));this.style.display="none",s&&(s.classList.add("is-img-error"),l.gold&&ia(s,e))},s.appendChild(c)}else l.gold&&ia(s,e);return l.gold||(s.appendChild(a("div","p-shade")),s.appendChild(a("div","p-title",e.title))),s._item=e,s._activate=function(){Gn(e)},s}var la=[{name:"DSports / DirecTV Sports",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/DirecTV_Sports_Latin_America_%282018%29.png/960px-DirecTV_Sports_Latin_America_%282018%29.png",streamUrl:"tvplus:directvsports",channelCode:"cyx_DDF490BFAF3D882ACE33C"},{name:"DSports 2",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/DIRECTV_Sports_2_Latin_America_%282018%29.svg/960px-DIRECTV_Sports_2_Latin_America_%282018%29.svg.png",streamUrl:"tvplus:directvsports2",channelCode:"cyx_61366620180839483689757919"},{name:"DSports +",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/DIRECTV_Sports%2B_Latin_America_%282018%29.png/960px-DIRECTV_Sports%2B_Latin_America_%282018%29.png",streamUrl:"tvplus:directvsportsplus",channelCode:"cyx_DDF490BFAF3D882ACE33C"},{name:"ON DIRECTV HD",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/DirecTV_Sports_Latin_America_%282018%29.png/960px-DirecTV_Sports_Latin_America_%282018%29.png",channelCode:"cyx_61366620180839483689757919"},{name:"ESPN",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/960px-ESPN_wordmark.svg.png",streamUrl:"tvplus:espn",channelCode:"ST☆R+HD_cyx"},{name:"ESPN 2",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/ESPN2_logo.svg/960px-ESPN2_logo.svg.png",streamUrl:"tvplus:espn2",channelCode:"ST☆R+ 2 HD_cyx"},{name:"ESPN 3",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/ESPN3_logo.svg/960px-ESPN3_logo.svg.png",streamUrl:"tvplus:espn3",channelCode:"ST☆R+ 3 HD_cyx"},{name:"ESPN 4",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/ESPN_4_logo.svg/960px-ESPN_4_logo.svg.png",streamUrl:"tvplus:espn4",channelCode:"ST☆R+ 4 HD_cyx"},{name:"ESPN 5",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/960px-ESPN_wordmark.svg.png",streamUrl:"tvplus:espn5",channelCode:"ST☆R+HD_cyx"},{name:"ESPN 6",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/960px-ESPN_wordmark.svg.png",streamUrl:"tvplus:espn6",channelCode:"ST☆R+ 2 HD_cyx"},{name:"ESPN 7",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/960px-ESPN_wordmark.svg.png",streamUrl:"tvplus:espn7",channelCode:"ST☆R+ 3 HD_cyx"},{name:"ESPN Premium",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/ESPN_Premium_logo.svg/960px-ESPN_Premium_logo.svg.png",streamUrl:"tvplus:espnpremiumlat",channelCode:"ST☆R+HD_cyx"},{name:"ESPN México",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/960px-ESPN_wordmark.svg.png",streamUrl:"tvplus:espnmexico",channelCode:"ST☆R+HD_cyx"},{name:"ESPN 2 México",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/b/bf/ESPN2_logo.svg/960px-ESPN2_logo.svg.png",streamUrl:"tvplus:espn2mexico",channelCode:"ST☆R+ 2 HD_cyx"},{name:"ESPN 3 México",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/b/be/ESPN3_logo.svg/960px-ESPN3_logo.svg.png",streamUrl:"tvplus:espn3mexico",channelCode:"ST☆R+ 3 HD_cyx"},{name:"ESPN 4 México",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/ESPN_4_logo.svg/960px-ESPN_4_logo.svg.png",streamUrl:"tvplus:espn4mexico",channelCode:"ST☆R+ 4 HD_cyx"},{name:"ESPN 5 México",logo:"https://upload.wikimedia.org/wikipedia/commons/thumb/2/2f/ESPN_wordmark.svg/960px-ESPN_wordmark.svg.png",streamUrl:"tvplus:espn5mexico",channelCode:"ST☆R+HD_cyx"}];function sa(e){var t,a,n,r=e&&e.channels,i=[];if(!r||!r.length)return null;for(t=0;t<r.length;t++)(a=r[t])&&(a.streamUrl||a.channelCode)&&(n={name:a.name,logo:a.logo||"",group:a.group||e.name||"Addon",isAddon:!0,now:"En vivo",next:"",time:"",fav:!1,url:a.streamUrl||"",streamUrl:a.streamUrl||"",channelCode:a.channelCode||"m3u_"+(i.length+1),index:i.length+1},i.push(n));return i}var ca=[{id:"es_tdt",name:"España - Canales Nacionales y TDT",url:"https://iptv-org.github.io/iptv/countries/es.m3u",desc:"320+ canales: La 1, La 2, Antena 3, Telecinco, laSexta, autonómicas"},{id:"co_nat",name:"Colombia - Canales Nacionales",url:"https://iptv-org.github.io/iptv/countries/co.m3u",desc:"Caracol, RCN, Señal Colombia, Teleantioquia, canales regionales"},{id:"mx_nat",name:"México - Televisión Abierta y Cable",url:"https://iptv-org.github.io/iptv/countries/mx.m3u",desc:"Las Estrellas, Azteca 7, Azteca Uno, Canal 5, Imagen TV"},{id:"ar_nat",name:"Argentina - Canales Nacionales",url:"https://iptv-org.github.io/iptv/countries/ar.m3u",desc:"Telefe, El Trece, TV Pública, América TV, El Nueve"},{id:"cl_nat",name:"Chile - Televisión Nacional",url:"https://iptv-org.github.io/iptv/countries/cl.m3u",desc:"TVN, Mega, Chilevisión, Canal 13, La Red"},{id:"pe_nat",name:"Perú - Canales Nacionales",url:"https://iptv-org.github.io/iptv/countries/pe.m3u",desc:"América TV, ATV, Latina Televisión, Panamericana, TV Perú"},{id:"latam_spa",name:"Latinoamérica e Hispanoamérica",url:"https://iptv-org.github.io/iptv/languages/spa.m3u",desc:"800+ canales en español de toda América Latina y el Caribe"},{id:"movies_iptv",name:"Cine y Películas 24/7",url:"https://iptv-org.github.io/iptv/categories/movies.m3u",desc:"Cine continuo, películas clásicas, acción, suspenso y comedia 24/7"},{id:"series_iptv",name:"Series y Maratones 24/7",url:"https://iptv-org.github.io/iptv/categories/series.m3u",desc:"Canales continuos de series de culto, sitcoms y drama"},{id:"sports_iptv",name:"Deportes Internacionales",url:"https://iptv-org.github.io/iptv/categories/sports.m3u",desc:"Fútbol, baloncesto, automovilismo y eventos deportivos"},{id:"directv_espn",name:"DirecTV Sports y ESPN",desc:"DSports (1, 2, +), ON DIRECTV, ESPN (1-7, Premium, México 1-5), TyC Sports, TUDN, Sky Sports, Fox Sports y más con resolución dinámica",channels:la},{id:"animation_iptv",name:"Animación y Caricaturas 24/7",url:"https://iptv-org.github.io/iptv/categories/animation.m3u",desc:"Canales continuos de animación infantil, caricaturas y anime"},{id:"documentary_iptv",name:"Documentales y Ciencia",url:"https://iptv-org.github.io/iptv/categories/documentary.m3u",desc:"Naturaleza, historia, ciencia, tecnología y cultura"},{id:"music_iptv",name:"Música y Conciertos",url:"https://iptv-org.github.io/iptv/categories/music.m3u",desc:"Canales musicales, conciertos en vivo, pop, rock, urbano y latino"},{id:"dibujos_animados",name:"Dibujos animados",url:"https://mametchikitty.github.io/Listas-IPTV/dibujos-animados.m3u",desc:"279 episodios de series animadas clásicas, agrupados por título"},{id:"studio_ghibli_latino",name:"Studio Ghibli Latino",url:"https://mametchikitty.github.io/Listas-IPTV/studio-ghibli-latino.m3u",desc:"23 películas de Studio Ghibli en español latino"},{id:"cur_espanol",name:"Español · lista curada",url:"http://127.0.0.1:8915/m3u/espanol-curada.m3u",desc:"1.843 canales en español que respondieron señal (probados el 14/12/2026)"},{id:"cur_colombia",name:"Colombia · lista curada",url:"http://127.0.0.1:8915/m3u/colombia-curada.m3u",desc:"137 canales de Colombia que respondieron señal (probados el 14/12/2026)"},{id:"cur_series",name:"Series · lista curada",url:"http://127.0.0.1:8915/m3u/series-curada.m3u",desc:"399 canales de series que respondieron señal (probados el 14/12/2026)"},{id:"cur_documentales",name:"Documentales · lista curada",url:"http://127.0.0.1:8915/m3u/documentales-curada.m3u",desc:"179 canales de documentales que respondieron señal (probados el 14/12/2026)"},{id:"cur_animacion",name:"Animación · lista curada",url:"http://127.0.0.1:8915/m3u/animacion-curada.m3u",desc:"133 canales de animación que respondieron señal (probados el 14/12/2026)"},{id:"canales_oficiales",name:"Canales oficiales · HLS",url:"http://127.0.0.1:8915/m3u/canales-oficiales.m3u",desc:"Señales públicas sin anuncios: NASA TV, DW English, NHK World, TRT World y Red Bull TV"},{id:"tecnotv_curada",name:"TecnoTV · filtrada (sin radios)",url:"http://127.0.0.1:8915/m3u/tecnotv-curada.m3u",desc:"1.718 canales de las 9 listas de TecnoTV, sin radios ni duplicados"},{id:"mametchi_extras",name:"MametchiKitty · Extras",url:"http://127.0.0.1:8915/m3u/mametchi-extras.m3u",desc:"7 películas de archive.org: Animal Crossing, Winnie the Pooh, Un jefe en pañales 1/2, Sylvanian Families, Super Mario Bros y Elementos"},{id:"nova_tv",name:"Nova TV",url:"https://syntorq.com/api/nova/channels.m3u",desc:"1.039 canales únicos: TV abierta, noticias, cine, series, deportes, FAST… (Syntorq, token automático)",count:1039},{id:"sotoflix_tv",name:"SotoFlix TV en vivo",url:"http://127.0.0.1:8915/m3u/sotoflix-tv-en-vivo.m3u",desc:"2.541 canales en vivo en 83 grupos desde el catálogo de SotoFlix (28/12/2026)",count:2541,full:!0},{id:"sotoflix_cine_series",name:"SotoFlix Cine y Series",url:"http://127.0.0.1:8915/m3u/sotoflix-cine-y-series.m3u",desc:"136 canales de Cine y Series del catálogo de SotoFlix (NETFLIX HD, HBO, Warner, Cinemax…)",count:136,full:!0}];function da(e,t){if(!(e&&e.filter&&t&&t.length))return t||[];var a=null;try{a=new RegExp(e.filter,"i")}catch(e){a=null}if(!a)return t;for(var n=[],r=0;r<t.length;r++){var i=t[r];i&&a.test(String(i.name||"")+" "+String(i.group||""))&&n.push(i)}return n}function ua(){var e=null;try{var t=localStorage.getItem("xuper_m3u_addons");if(t){var a=JSON.parse(t);Array.isArray(a)&&a.length&&(e=a)}}catch(t){}if(e&&e.length){for(var n={},r=0;r<e.length;r++)e[r]&&e[r].id&&(n[e[r].id]=!0);for(var i=e.slice(),o=!1,l=0;l<ca.length;l++)if(n[ca[l].id]){if(ca[l].channels&&ca[l].channels.length)for(var s=0;s<i.length;s++)if(i[s]&&i[s].id===ca[l].id){var c=!1;try{c=!!i[s].channels&&JSON.stringify(i[s].channels)===JSON.stringify(ca[l].channels)}catch(t){}c||(i[s]=ca[l],o=!0);break}}else i.push(ca[l]),n[ca[l].id]=!0,o=!0;if(o)try{localStorage.setItem("xuper_m3u_addons",JSON.stringify(i))}catch(t){}return i}var d=ca.slice();try{localStorage.setItem("xuper_m3u_addons",JSON.stringify(d))}catch(t){}return d}function pa(e){try{localStorage.setItem("xuper_m3u_addons",JSON.stringify(e||[]))}catch(e){}}var fa={id:"directv_espn_live",name:"DirecTV / ESPN",channels:la},va=[{id:76182,name:"Todos",code:"ba397e42-b664-11ed-8c55-768dd7bc60d3"},{id:76206,name:"Deportes",code:"dc520f12-b664-11ed-8b54-768dd7bc60d3"},fa,{id:87034,name:"Vivo gratis",code:"77EA75EF523AB44B01D707781892485E"},{id:76205,name:"Cine y Series",code:"db7b71dc-b664-11ed-8b54-768dd7bc60d3"},{id:77970,name:"Más popular",code:"78C5EC9959371B7FEFE6E14AF48A1904"},{id:77690,name:"Venezuela",code:"235F792997A0A714FCD96778BCF05172"},{id:76188,name:"Colombia",code:"d463893e-b664-11ed-8b54-768dd7bc60d3"},{id:76190,name:"Ecuador",code:"d66e9124-b664-11ed-8b54-768dd7bc60d3"},{id:76207,name:"Chile",code:"dd9600fe-b664-11ed-8b54-768dd7bc60d3"},{id:76197,name:"México",code:"d908f618-b664-11ed-8b54-768dd7bc60d3"},{id:76187,name:"Perú",code:"d425d4d6-b664-11ed-8b54-768dd7bc60d3"},{id:76202,name:"Bolivia",code:"daa53324-b664-11ed-8b54-768dd7bc60d3"},{id:76201,name:"Uruguay",code:"da865fe4-b664-11ed-8b54-768dd7bc60d3"},{id:77688,name:"Paraguay",code:"CE922BD5FE46DFBDE587348E82E4F239"},{id:77689,name:"Panamá",code:"313CC1DF490076FB3F72EA0086645764"},{id:77988,name:"Puerto Rico",code:"E07E20F2A12DB9436DCCB6F3B9B5024B"},{id:76191,name:"España",code:"d6962ea0-b664-11ed-8b54-768dd7bc60d3"},{id:77691,name:"Costa Rica",code:"30CBEC64059510DC85E03A61AEEE431A"},{id:76194,name:"Estados Unidos",code:"d862ef98-b664-11ed-8b54-768dd7bc60d3"},{id:79127,name:"Centroamérica",code:"427FC371C2D4A520799642758D171591"},{id:79134,name:"Honduras",code:"983EFE77932E9378816362F80E7DD93E"},{id:79145,name:"El Salvador",code:"5AA6C7CDB005B41F1E13BE66088FB351"},{id:79147,name:"República Dominicana",code:"EDB4CA7F458A2553ACBE9A607DD02934"},{id:76193,name:"Noticias",code:"d8332ccc-b664-11ed-8b54-768dd7bc60d3"},{id:77977,name:"Full HD",code:"C4088392E9152F9E5C7D1671005951A2"},{id:76204,name:"HD+(265)",code:"db2f3830-b664-11ed-8b54-768dd7bc60d3"},{id:76198,name:"PlayBack",code:"d9fc1c26-b664-11ed-8b54-768dd7bc60d3"},{id:76186,name:"NFL PASS",code:"d3d9d2ca-b664-11ed-8b54-768dd7bc60d3"},{id:76184,name:"NBA PASS",code:"d36df230-b664-11ed-8b54-768dd7bc60d3"},{id:76195,name:"MLB PASS",code:"d881fb4a-b664-11ed-8b54-768dd7bc60d3"},{id:76196,name:"Cultura",code:"d89d00a2-b664-11ed-8b54-768dd7bc60d3"},{id:76183,name:"Música",code:"d314839e-b664-11ed-8b54-768dd7bc60d3"},{id:79146,name:"Infantil",code:"64334F25B2394B11A1FF1B060D6B377C"},{id:79148,name:"Religioso",code:"E75C698363490CE8F2441F43FB96E752"},{id:76192,name:"Desde Internet",code:"d69d9f50-b664-11ed-8b54-768dd7bc60d3"},{id:76200,name:"EVENTOS PPV",code:"da7619a4-b664-11ed-8b54-768dd7bc60d3"},{id:76189,name:"24/7",code:"d51b21ac-b664-11ed-8b54-768dd7bc60d3"},{id:76208,name:"18+",code:"ddc200aa-b664-11ed-8b54-768dd7bc60d3"},{id:"addons",name:"Addons M3U",isAddon:!0}],ha=va.slice(),ga=va[0],ma=!1,ya=!1,ba=!1,Ca=0,wa=null,Sa=null,xa=null,Ma=0,ka=null,_a="",La=!1,Ta=!1,Ea=null,Da=!1,Ia=!1,Aa=!1,Oa="",Pa=!1,qa=null;function Na(e,a){var n=J[e];if(n){var r=ue(n);n.fav=r;Qa(r?"Canal añadido a favoritos":"Canal quitado de favoritos");if(a){var i=a.querySelector(".channel-star");i&&(i.innerHTML=t(r))}if(Aa&&!r)__xSetFav(!0,{key:"",keepKey:!1,index:e});else{"player"===ee.screen?Ll(e):"home"===ee.screen&&$a(Aa),Fa()}}}function Fa(){for(var e=document.querySelectorAll(".f-fav, .pc-btn-fav"),t=0;t<e.length;t++)e[t].classList.toggle("is-active",!!Aa);var n=document.querySelector("#home-notify .notify-item.favorite");n&&n.classList.toggle("is-active",!!Aa);var d=document.getElementById("dpb-live-fav");d&&(d.textContent=Aa?"★ Favoritos ✓":"★ Favoritos",d.classList.toggle("is-active",!!Aa));var r=(qe||document).querySelector(".pc-cat-badge");r&&(r.textContent=Aa?"Favoritos":ga&&ga.name||"Todos")}function Ra(e){return!(!e||"76182"!==String(e.id)&&!/^(todos?|all)$/i.test(String(e.name||"")))}function Ba(e){Oa="",Aa&&__xSetFav(!1,{silent:!0}),Fa(),Ua(function(){for(var e=ha&&ha.length?ha:va,t=0;t<e.length;t++)if(Ra(e[t]))return e[t];return{id:76182,name:"Todos"}}()),"home"===ee.screen?$a(!1):"player"===ee.screen&&Ll(0),Qa("Mostrando todos los canales"),e&&kt(e)}function Ha(){if(Ma++,_a="",ka&&(clearTimeout(ka),ka=null),ge&&ge.classList.remove("is-preview-playing","is-preview-loading"),xa&&(xa.textContent=""),Sa){try{Sa.pause()}catch(e){}Sa.removeAttribute("src");try{Sa.src="",Sa.load()}catch(e){}}}function Va(e){ka&&clearTimeout(ka),ka=setTimeout(function(){ka=null,function(e){if(Sa&&e&&(e.channelCode||e.streamUrl)&&"home"===ee.screen&&0===ee.tab){var t=e.channelCode||e.streamUrl;if(t!==_a||!ge||!ge.classList.contains("is-preview-loading")&&!ge.classList.contains("is-preview-playing")){Ha(),_a=t;var a=++Ma;ge.classList.add("is-preview-loading"),xa&&(xa.textContent="Cargando "+(e.name||"canal")+"…"),U("resolveLive",e.streamUrl?{streamUrl:e.streamUrl}:{channelCode:e.channelCode},function(e,t){if(a===Ma&&"home"===ee.screen&&0===ee.tab){!e&&t&&V("live",t);var n=!e&&t&&!1!==t.returnValue&&(t.proxyPath||t.url);if(!n)return ge.classList.remove("is-preview-loading"),void(xa&&(xa.textContent=""));var r=function(){a===Ma&&(ge.classList.remove("is-preview-loading"),ge.classList.add("is-preview-playing"),xa&&(xa.textContent=""))};Sa.onloadeddata=r,Sa.oncanplay=r,Sa.onplaying=r,Sa.ontimeupdate=function(){Sa.currentTime>0&&r()},Sa.onerror=function(){a===Ma&&(ge.classList.remove("is-preview-loading","is-preview-playing"),xa&&(xa.textContent=""))};try{Sa.muted=!1,Sa.volume=1,Sa.removeAttribute("muted"),Sa.setAttribute("type","application/x-mpegurl"),Sa.src=n,Sa.load();var i=Sa.play();i&&i.catch&&i.catch(function(){})}catch(e){ge.classList.remove("is-preview-loading")}}})}}}(e||J[ee.channel])},220)}function Ua(e,t){var a,n;e&&(ga=e,(Aa||J!==__xLiveBase)&&__xSetFav(!1,{silent:!0}),Fa(),bl(),function(){if(qe){var e=qe.querySelector(".pc-cat-badge");e&&ga&&(e.textContent=ga.name)}}(),e.addonUrl||e.channels&&e.channels.length?(n=function(){t&&t()},rs("Cargando canales de "+((a=e).name||"Addon")+"…"),za([a],function(e){if(!e||!e.length)return rs(""),Qa("No hay señales disponibles en "+(a.name||"esta categoría")+" en este momento."),__xLiveBase.splice(0,__xLiveBase.length),Aa&&__xSetFav(!0,{silent:!0}),$a(Aa),Ll(),void(n&&n());ja(e,n)})):e.isAddon?Wa(function(){t&&t()}):Xa(e.id,function(){t&&t()},!0))}function za(e,t){if(!e||!e.length)return t&&t([]);var a,n=[],r=e.length;function i(){--r<=0&&t&&t(n)}for(a=0;a<e.length;a++)(function(e){var t,a=sa(e);if(a&&a.length){for(t=0;t<a.length;t++)n.push(a[t]);return i()}if(e.xtream){U("xtreamChannels",e.xtream,function(t,a){for(var r=a&&a.channels||[],o=0;o<r.length;o++)n.push(r[o]);i()});return}if(!e.url)return i();U("fetchM3u",{url:e.url},function(t,a){for(var r=a&&a.channels?da(e,a.channels):[],o=0;o<r.length;o++)n.push(r[o]);i()})})(e[a])}function ja(e,t){rs("");__xLiveBase.splice(0,__xLiveBase.length);for(var a=0,n=!1;a<e.length;a++)e[a].index=a+1,__xLiveBase.push(e[a]),__xfavRemember(e[a])&&(n=!0);n&&__xfavPersist();if(Aa){__xSetFav(!0,{silent:!0,keepKey:!0}),$a(Aa),Ll()}else{ee.channel=0,$a(Aa),Ll(),__xLiveBase[0]&&he&&(he.textContent=__xLiveBase[0].name),"player"===ee.screen&&"live"===ee.playerMode&&(Us(),Hs(__xLiveBase[0],!0))}t&&t()}function Wa(e){var t=ua();if(!t||!t.length)return __xLiveBase.splice(0,__xLiveBase.length),Aa&&__xSetFav(!0,{silent:!0}),$a(Aa),Ll(),void(e&&e());rs("Cargando canales de Addon…"),za(t,function(t){ja(t,e)})}function Xa(e,t,a){var n=e||76182;if(a||!ba||wa!==n){var r=++Ca;wa=n,ba=!0,ya=!1;!Aa&&!__xLiveBase.length&&(ee.channel=0,$a(Aa),Ll());var i=1,o=!1,l=0;!function e(){U("liveChannels",{columnId:n,pageNum:i,pageSize:20},function(a,s){if(r===Ca){var c=s&&s.channels?s.channels:[],__bchg=!1;if(!a&&c.length){1===i&&__xLiveBase.splice(0,__xLiveBase.length);for(var d={},u=0;u<__xLiveBase.length;u++)__xLiveBase[u]&&__xLiveBase[u].channelCode&&(d[__xLiveBase[u].channelCode]=!0);for(var p=0;p<c.length;p++){var f=c[p];!f||f.channelCode&&d[f.channelCode]||(f.channelCode&&(d[f.channelCode]=!0),__xLiveBase.push(f),__xfavRemember(f)&&(__bchg=!0))}__bchg&&__xfavPersist()}if(!a){l=0;var v=1===i,h=!(s&&s.hasMore&&c.length);ya=!0;if(!Aa){!pe&&function(){var e,t=ne&&ne.liveChannel;if(!t)return!1;for(e=0;e<__xLiveBase.length;e++)if(se(__xLiveBase[e])===t)return ee.channel=e,!0;return!1}()&&(pe=!0),ee.channel>=__xLiveBase.length&&(ee.channel=0),(v||h)&&($a(Aa),"player"===ee.screen&&ee.channelsOpen&&Ll()),__xLiveBase[ee.channel]&&he&&(he.textContent=__xLiveBase[ee.channel].name),"player"===ee.screen&&"live"===ee.playerMode?(v||h)&&Us():v&&Va(__xLiveBase[ee.channel])}else if(__bchg){__xSetFav(!0,{silent:!0}),$a(Aa),"player"===ee.screen&&ee.channelsOpen&&Ll()}}if(o||(o=!0,ma||(ma&&ha.length||U("liveCategories",{},function(e,t){var a=[];if(t&&t.categories&&t.categories.length)for(var n=0;n<t.categories.length;n++){var r=t.categories[n],i=r.name;"ChannelList"!==i&&76182!==r.id||(i="Todos"),a.push({id:r.id,name:i,code:r.code,isAddon:!1})}else a=va.slice();!function(){for(var e=0;e<a.length;e++)if(a[e]&&a[e].id===fa.id)return;a.push(fa)}(),a.push({id:"addons",name:"Addons M3U",isAddon:!0}),ha=a,ma=!(t&&t.fallback),ga||(ga=ha[0]),bl()})),t&&t(a,s)),!a&&s&&s.hasMore&&c.length)return i++,void setTimeout(e,25);if(a&&ya&&l<2)return l++,void setTimeout(e,900);if(a&&ya)return Aa||$a(Aa),Qa("Lista incompleta: el portal no respondió. Vuelve a elegir la categoría."),void(ba=!1);ba=!1,a&&!ya&&setTimeout(function(){r===Ca&&Xa(n)},2500)}})}()}}function $a(e,n){var i=ee.focus,o=i&&void 0!==i._channel?i._channel:-1,l=i&&i.classList&&i.classList.contains("channel-star");if(ye)if(r(ye),tt=[],lt={},J.length){var s=Ka();e&&(s=s.filter(function(e){return!!ee.liveFavorites[se(J[e])]}));if(!s.length){ye.appendChild(a("div","live-list-status",Aa?"No hay canales favoritos que coincidan con la búsqueda":"No se encontraron canales"));return}for(var c=!!e,m0=function(e,t){var a=e.indexOf(t);a<0&&(a=0);return Math.min(Math.max(0,a-Math.floor(ht/2)),Math.max(0,e.length-ht))}(s,null==n?ee.channel:n),m1=Math.min(s.length,m0+ht),d=s.slice(m0,m1),u=0;u<d.length;u++){if(0===u&&m0>0){var sp1=a("div","live-spacer");sp1.style.height=m0*120+"px",ye.appendChild(sp1)}var p=d[u],f=a("div","live-row focusable");f._channel=p;var v=a("div","row-icon");J[p].logo&&(v.style.backgroundImage="url("+J[p].logo+")",v.style.backgroundSize="contain",v.style.backgroundRepeat="no-repeat",v.style.backgroundPosition="center");var h=a("div","row-play"),g=a("div","row-name",J[p].name),m=!(!ee.liveFavorites[se(J[p])]&&!J[p].fav),y=a("button","channel-star focusable"+(m?" is-favorite":""));y.innerHTML=t(m);var nm=a("div","row-num",String(J[p].index||p+1));f.appendChild(v),f.appendChild(nm),f.appendChild(h),f.appendChild(g),f.appendChild(y),p===ee.channel&&f.classList.add("is-current"),f._activate=function(e){return function(){Ja(e,!0),ps("live")}}(p),f._onMove=function(e,t){return function(a){if("left"===a){var n=document.querySelector(".live-fast .f-all")||document.querySelector(".live-fast .fast-btn");return n?(kt(n),!0):(et[0]&&kt(et[0]),!0)}if("up"===a){var r=(o=s.indexOf(e))>0?s[o-1]:-1,i=r>=0?lt[r]:null;return r>=0?(i||($a(!!c,r),i=lt[r]),!i||(kt(i),!0)):(!et[0]||kt(et[0]),!0)}if("down"===a){var o,l=(o=s.indexOf(e))<s.length-1?s[o+1]:-1,d=l>=0?lt[l]:null;if(l>=0)return d||($a(!!c,l),d=lt[l]),!d||(kt(d),!0);var u=document.querySelector(".live-fast .fast-btn");return!u||(kt(u),!0)}return"right"===a&&(kt(t),!0)}}(p,y),y._channel=p,y._activate=function(e,t){return function(){Na(e,null),t=tt.filter(function(t){return t._channel===e})[0],t&&kt(t.querySelector(".channel-star"))}}(p,y),y._onMove=function(e,t){return function(a){if("left"===a)return kt(t),!0;if("up"===a||"down"===a){var n=s.indexOf(e),r="up"===a?n-1:n+1,i=r>=0&&r<s.length?s[r]:-1,o=i>=0?lt[i]:null,l=o&&o.querySelector(".channel-star");if(i>=0)return l||($a(c,i),l=(o=lt[i])&&o.querySelector(".channel-star")),!l||(kt(l),!0);if("up"===a){var d=document.querySelector(".live-fast .f-srch");return!d||(kt(d),!0)}return!0}return"right"===a}}(p,f),f._magicActivate=function(e){return function(){Ja(e,!0)}}(p),Ht(f,f._magicActivate),Ht(y),ye.appendChild(f),lt[p]=f,tt.push(f)}var m2=s.length-m1;if(m2>0){var sp2=a("div","live-spacer");sp2.style.height=m2*120+"px",ye.appendChild(sp2)}ye.onscroll=function(){if(ye._shift||Date.now()<(ye._lockUntil||0))return;var k=Math.round(ye.scrollTop/120),tg=-1;if(k<m0&&m0>0)tg=Math.min(s.length-1,k+18);else if(k>m1-6&&m1<s.length)tg=Math.max(0,k-18);if(tg<0)return;ye._shift=1,$a(c,s[tg]),ye.scrollTop=Math.min(Math.max(0,tg-Math.floor(ht/2)),Math.max(0,s.length-ht))*120,ye._shift=0},ye.scrollTop=m0*120,ye._lockUntil=Date.now()+300;if(J[ee.channel]&&he&&(he.textContent=J[ee.channel].name),Ga(),"home"===ee.screen&&o>=0&&!Ct(i)){var b=tt.filter(function(e){return e._channel===o})[0];b&&kt(l&&b.querySelector(".channel-star")||b)}}else ye.appendChild(a("div","live-list-status",Aa?(Oa?"No hay canales favoritos que coincidan con la búsqueda":"Aún no tienes canales favoritos. Pulsa la estrella de un canal para agregarlo."):ya?"No se encontraron canales":"Cargando canales…"))}function Ga(){if(tt.length){var e=tt.filter(function(e){return e._channel===ee.channel})[0];if(e){var t=120*tt.indexOf(e),a=Math.max(0,ye.scrollHeight-ye.clientHeight),n=ye.scrollTop;t<n&&(n=t),t+100.5>n+ye.clientHeight&&(n=t+100.5-ye.clientHeight),St(ye,null,Math.max(0,Math.min(a,n)),180)}}}function Ja(e,t){e<0&&(e=0),e>J.length-1&&(e=J.length-1),ee.channel=e,J[e]&&(__xLiveNow=J[e]),"home"===ee.screen&&0===ee.tab&&$a(Aa,e);for(var a=0;a<tt.length;a++)tt[a].classList.toggle("is-current",tt[a]._channel===e);J[e]&&he&&(he.textContent=J[e].name),Ga(),"player"===ee.screen?(Oe&&Us(),"live"===ee.playerMode&&Hs(J[e],!!t)):"home"===ee.screen&&0===ee.tab&&Va(J[e])}function Ka(){for(var e=[],t=0;t<J.length;t++)de(J[t])&&e.push(t);return e}function Qa(e){var t=n("app-toast");t||((t=a("div","app-toast")).id="app-toast",(n("app")||document.body).appendChild(t)),t.textContent=e,t.style.display="block",t.style.opacity="1",Qa._timer&&clearTimeout(Qa._timer),Qa._timer=setTimeout(function(){t.style.opacity="0",setTimeout(function(){t.style.display="none"},300)},3200)}function Ya(e){Ea=e||{},Ta=!0;var t=n("dialog-update");if(t){t.classList.add("is-active");var i=n("du-title");i&&(i.textContent="Nueva versión disponible");var o=n("du-version-subtitle");o&&(o.textContent="Versión "+(e.latestVersion||"")+(e.releaseDate?" ("+e.releaseDate+")":""));var l=n("du-changelog");l&&(l.textContent=e.changelog||"Mejoras de estabilidad, rendimiento y optimizaciones de catálogo.");var s=n("du-status-container");s&&(s.style.display="none");var c=n("du-footer-actions");if(c){r(c);var d=a("button","du-btn du-btn-primary focusable","Actualizar ahora");d.id="du-btn-update",d._activate=function(){!function(){if(Ea&&Ea.ipkUrl){Ia=!0;var e=n("du-status-container");e&&(e.style.display="block");var t=n("du-progress-bar"),i=n("du-status-text"),o=n("du-status-subtext"),l=n("du-footer-actions");l&&r(l),t&&(t.style.width="4%"),i&&(i.textContent="Iniciando descarga..."),o&&(o.textContent="Por favor no apagues la TV ni salgas de la aplicación.");var s=v.serviceId||"com.webosflux.xuptertv.fidelity.service";if(F()&&window.PalmServiceBridge)try{return void window.webOS.service.request("luna://"+s,{method:"applyUpdate",parameters:{ipkUrl:Ea.ipkUrl,targetVersion:Ea&&(Ea.latestVersion||Ea.version)||"",subscribe:!0},subscribe:!0,resubscribe:!1,onSuccess:function(e){e&&(void 0!==e.percent&&t&&(t.style.width=Math.min(100,Math.max(0,e.percent))+"%"),e.message&&i&&(i.textContent=e.message),"success"===e.state&&(i&&(i.textContent="¡Actualización completada! Reiniciando XuperTV..."),t&&(t.style.width="100%"),setTimeout(function(){try{window.location.reload()}catch(e){}},4e3)))},onFailure:function(e){Ia=!1;var t=e&&e.errorText||"Error durante la instalación",n=t;if(/denied|permission|not permitted|method.*not|no existe/i.test(String(t))&&(n="El instalador de la TV está desactualizado. Desenchufa la TV 30 segundos, vuelve a abrir XuperTV y busca la actualización de nuevo."),i&&(i.textContent="Error: "+n),o&&(o.textContent="Comprueba tu red o intenta más tarde."),l){r(l);var s=a("button","du-btn du-btn-secondary focusable","Cerrar");s._activate=function(){Za()},l.appendChild(s),kt(s)}}})}catch(e){Ia=!1,i&&(i.textContent="Error: "+(e&&e.message))}else if(i&&(i.textContent="Modo simulador: actualizacion solo disponible en webOS"),Ia=!1,l){var c=a("button","du-btn du-btn-secondary focusable","Cerrar");c._activate=function(){Za()},l.appendChild(c),kt(c)}}}()};var u=a("button","du-btn du-btn-secondary focusable","Más tarde");u.id="du-btn-later",u._activate=function(){Da=!0,Za()},c.appendChild(d),c.appendChild(u),window.DialogManager?window.DialogManager.open("updateDialog",t,{returnFocus:ee.focus,initialFocus:d,canClose:function(){return!Ia},fallbackFocus:function(){if("home"===ee.screen){var e=document.querySelector(".home-tab.is-selected");return e&&Ct(e)?e:firstFocusable()}if("settings"===ee.screen){var t=document.querySelector(".settings-item.is-selected");return t&&Ct(t)?t:firstFocusable()}return null},onClose:function(){Ta=!1,t&&t.classList.remove("is-active")}}):kt(d)}}}function Za(e){if(window.DialogManager&&window.DialogManager.isOpen("updateDialog"))window.DialogManager.close("updateDialog",!!e);else{Ta=!1;var t=n("dialog-update");if(t&&t.classList.remove("is-active"),!e)if("home"===ee.screen){var a=document.querySelector(".home-tab.is-selected");if(a)kt(a);else{var r=firstFocusable();r&&kt(r)}}else if("settings"===ee.screen){var i=document.querySelector(".settings-item.is-selected");if(i)kt(i);else{var o=firstFocusable();o&&kt(o)}}}}var en=["https://raw.githubusercontent.com/cristianco7/XUPER-HYDRA-PORT-WEBOS/main/version.json","https://raw.githubusercontent.com/cristianco7/XUPER-HYDRA-PORT-WEBOS/feature/catalog-webos-compat/version.json","https://cdn.jsdelivr.net/gh/cristianco7/XUPER-HYDRA-PORT-WEBOS@main/version.json"];function tn(e){for(var t=String(e||"").replace(/^[^\d]*/,"").split("."),a=[],n=0;n<t.length;n++)a.push(parseInt(t[n],10)||0);return a}function an(e,t){for(var a=tn(e),n=tn(t),r=Math.max(a.length,n.length),i=0;i<r;i++){var o=a[i]||0,l=n[i]||0;if(o!==l)return o>l?1:-1}return 0}function nn(e,t){if(e>=en.length)return t("No se pudo consultar el servidor de actualizaciones");var a=new XMLHttpRequest,n=!1,r=setTimeout(function(){if(!n){n=!0;try{a.abort()}catch(e){}nn(e+1,t)}},12e3);function i(){n||(n=!0,clearTimeout(r),nn(e+1,t))}try{a.open("GET",en[e]+"?t="+Date.now(),!0),a.onreadystatechange=function(){if(4===a.readyState)if(a.status<200||a.status>=300)i();else{var e;try{e=JSON.parse(a.responseText)}catch(e){return void i()}e&&e.version?n||(n=!0,clearTimeout(r),t(null,e)):i()}},a.onerror=i,a.ontimeout=i,a.send(null)}catch(e){i()}}function rn(e,t){nn(0,function(a,n){if(a)return t(a);var r=n.version||"0.0.0";t(null,{updateAvailable:an(r,e)>0,currentVersion:e,latestVersion:r,ipkUrl:n.ipkUrl||"",changelog:n.changelog||"",releaseDate:n.releaseDate||"",viaFallback:!0})})}function on(t,a){var n=e;function r(e){a&&a(null,e),e&&e.updateAvailable?t&&Da||Ya(e):t||Qa("Tienes la versión más reciente (v"+n+")")}U("checkUpdate",{currentVersion:n},function(e,i){if(!e)return r(i);/denied|permission|not permitted|method|not exist|no existe|unknown|módulo|modulo|no carg|no disponible|no está disponible/i.test(String(e||""))?rn(n,function(n,i){if(!n&&i)return r(i);a&&a(e,null),t||Qa("El módulo de actualizaciones necesita reiniciarse: desenchufa la TV 30 segundos y vuelve a intentarlo.")}):(a&&a(e,null),t||Qa("No se pudo comprobar actualizaciones: "+e))},15e3)}function ln(e){La=!0;var t=n("dialog-addons");if(t){var a=e||ee.focus;t.classList.add("is-active"),hn();var r=n("da-btn-write-url")||n("da-custom-url")||t.querySelector(".focusable");window.DialogManager?window.DialogManager.open("addons",t,{returnFocus:a,initialFocus:r,fallbackFocus:function(){if(ee.channelsOpen&&qe){var e=qe.querySelector("#pc-btn-addons");if(e&&Ct(e))return e;if(Oe&&Ct(Oe))return Oe}return null},onClose:function(){La=!1,t&&t.classList.remove("is-active")}}):r&&kt(r)}}function sn(){if(window.DialogManager&&window.DialogManager.isOpen("addons"))window.DialogManager.close("addons");else{La=!1;var e=n("dialog-addons");if(e&&(e.classList.remove("is-active"),ee.channelsOpen))kt((qe?qe.querySelector("#pc-btn-addons"):null)||Oe)}}window.openAddonsDialog=ln,window.closeAddonsDialog=sn;var cn="",dn=null,un=null;function pn(){var e=n("url-kb-input");e&&(e.value=cn)}function fn(e,t){if(cn=e||"",dn=t,un=n("dialog-url-kb"),function(){var e=n("url-kb-grid");if(e&&!(e.children.length>0)){for(var t=[["1","2","3","4","5","6","7","8","9","0","-","_"],["q","w","e","r","t","y","u","i","o","p","/",":"],["a","s","d","f","g","h","j","k","l",".","?","="],["z","x","c","v","b","n","m","@","#","&","%","+"],[{label:"https://",val:"https://"},{label:"http://",val:"http://"},{label:".m3u8",val:".m3u8"},{label:".m3u",val:".m3u"},{label:".com",val:".com"},{label:"Espacio",val:" ",cls:"url-kb-key-space"},{label:"Borrar",action:"backspace",cls:"url-kb-key-del"},{label:"Listo",action:"save",cls:"url-kb-key-done"}]],r=0;r<t.length;r++){for(var i=a("div","url-kb-row"),o=0;o<t[r].length;o++){var l=t[r][o],s="object"==typeof l,c=s?l.label:l,d=s?l.val:l,u=s?l.action:null,p=a("button","url-kb-key focusable"+(s&&l.cls?" "+l.cls:""),c);(function(e,t){p._activate=function(){"backspace"===t?cn.length>0&&(cn=cn.slice(0,-1),pn()):"save"===t?vn(!0):e&&(cn+=e,pn())},Ht(p)})(d,u),i.appendChild(p)}e.appendChild(i)}var f=n("url-kb-btn-backspace");f&&(f._activate=function(){cn.length>0&&(cn=cn.slice(0,-1),pn())},Ht(f));var v=n("url-kb-btn-clear");v&&(v._activate=function(){cn="",pn()},Ht(v));var h=n("url-kb-btn-save");h&&(h._activate=function(){vn(!0)},Ht(h));var g=n("url-kb-btn-cancel");g&&(g._activate=function(){vn(!1)},Ht(g))}}(),pn(),un){un.classList.add("is-active");var r=un.querySelector(".url-kb-key");window.DialogManager?window.DialogManager.open("urlKeyboard",un,{returnFocus:ee.focus,initialFocus:r,onClose:function(){un&&un.classList.remove("is-active")}}):r&&kt(r)}}function vn(e){if(e&&dn&&dn(cn),window.DialogManager&&window.DialogManager.isOpen("urlKeyboard"))window.DialogManager.close("urlKeyboard");else if(un){un.classList.remove("is-active");var t=n("da-custom-url");t&&kt(t)}}function hn(){for(var e=n("da-presets-list"),t=n("da-installed-list"),i=ua(),o={},l=0;l<i.length;l++)o[i[l].id||i[l].url]=!0;if(e){r(e);for(var s=0;s<ca.length;s++)(function(t){var n=a("div","da-preset-item"),r=a("div","da-preset-info");r.appendChild(a("div","da-preset-name",t.name)),r.appendChild(a("div","da-preset-desc",t.desc)),n.appendChild(r);var i=!!o[t.id||t.url],l=a("button","da-preset-btn focusable"+(i?" is-installed":""),i?"Instalado":"+ Instalar");l._activate=function(){i||(l.textContent="Instalando…",gn(t,function(e,t){e?(l.textContent="Error",setTimeout(function(){l.textContent="+ Instalar"},2e3)):(hn(),ga&&ga.isAddon&&Wa())}))},Ht(l),n.appendChild(l),e.appendChild(n)})(ca[s])}if(t)if(r(t),i.length)for(var c=0;c<i.length;c++)(function(e,n){var r=a("div","da-installed-item"),o=a("div","da-installed-info"),l=a("div","da-preset-name",e.name),s=a("div","da-preset-desc",(e.count?e.count+" canales • ":"")+(e.url||"lista curada"));o.appendChild(l),o.appendChild(s),r.appendChild(o);var c=a("button","da-del-btn focusable","Eliminar");c._activate=function(){i.splice(n,1),pa(i),hn(),ga&&ga.isAddon&&Wa()},Ht(c),r.appendChild(c),t.appendChild(r)})(i[c],c);else t.appendChild(a("div","da-installed-empty","No hay addons personalizados instalados aún. Instala una lista recomendada arriba o escribe una URL."));var d=n("da-custom-url"),u=n("da-btn-write-url"),p=function(){fn(d&&d.value||"",function(e){d&&(d.value=e);var t=n("da-btn-add-custom");t&&kt(t)})};d&&(d._activate=p,Ht(d)),u&&(u._activate=p,Ht(u));var f=n("da-btn-add-custom");f&&(f._activate=function(){var e=n("da-custom-url"),t=e?(e.value||"").trim():"";t&&/^https?:\/\//i.test(t)?(f.textContent="Descargando…",gn({id:"custom_"+Date.now(),name:"Lista Personalizada",url:t},function(t,a){f.textContent="Agregar",t?alert("No se pudo cargar la lista M3U: "+t):(e&&(e.value=""),hn(),ga&&ga.isAddon&&Wa())})):alert("Por favor introduce una URL válida (http:// o https://)")},Ht(f));var v=n("da-btn-exit");v&&(v._activate=function(){sn()},Ht(v))}function gn(e,t){var a=sa(e);if(a&&a.length){var n,r=ua(),i=!1;for(n=0;n<r.length;n++)if(r[n]&&(r[n].id===e.id||e.url&&r[n].url===e.url)){r[n]={id:e.id||r[n].id,name:e.name||r[n].name,desc:e.desc||r[n].desc||"",channels:e.channels,count:a.length},i=!0;break}return i||r.push({id:e.id||"addon_"+Date.now(),name:e.name||"Lista M3U",desc:e.desc||"",channels:e.channels,count:a.length}),pa(r),void(t&&t(null,a.length))}U("fetchM3u",{url:e.url},function(a,n){var r=n&&n.channels?da(e,n.channels):[];if(!a&&r.length){for(var i=ua(),o=!1,l=0;l<i.length;l++)if(i[l].url===e.url){i[l].count=r.length,e.filter&&(i[l].filter=e.filter),o=!0;break}o||i.push({id:e.id||"addon_"+Date.now(),name:e.name||"Lista M3U",url:e.url,count:r.length,filter:e.filter||""}),pa(i),t&&t(null,r.length)}else t&&t(a||"No se encontraron canales en la lista")})}window.openUrlKeyboard=fn,window.closeUrlKeyboard=vn;var mn={bigW:898,bigH:494,bigY:20,smallW:438,smallH:220,smallY:532,bigX:[48,974],smallX:[48,510,972,1434]};function yn(e,t,n,r,o,l){l=l||{};var s=a("div","bento focusable");i(s,t,n,r,o);var c=e?e.landscape||e.poster:"";if(c){var d=a("img","bento-img");d.setAttribute("data-poster-src",c),d.onerror=function(){if(this.src&&0===this.src.indexOf("https://")&&!this._httpFallback)return this._httpFallback=!0,void(this.src=this.src.replace("https://","http://"));this.style.display="none",s&&s.classList.add("is-img-error")},s.appendChild(d)}return l.shade&&s.appendChild(a("div","bento-shade")),l.title&&e&&s.appendChild(a("div","bento-title",e.title)),l.badge&&s.appendChild(a("div","bento-badge",l.badge)),s._item=e,e&&(s._activate=function(){Gn(e)}),ta(),s}function bn(e,t,n,r){var o=a("div","bento-dots");i(o,e,t,21+40*Math.max(0,n-1),11);for(var l=0;l<n;l++)o.appendChild(a("span","bento-dot"+(l===r?" is-active":"")));return o}function Cn(e,t,a){a=a||{};var n=t.length?t:u;if(n.length){var r,i=null;for(r=0;r<2;r++){var o=yn(n[r%n.length],mn.bigX[r],mn.bigY,mn.bigW,mn.bigH,{shade:!1!==a.shade,title:a.titles});0===r&&(i=o),e.appendChild(o)}for(r=0;r<4;r++)e.appendChild(yn(n[(r+2)%n.length],mn.smallX[r],mn.smallY,mn.smallW,mn.smallH,{shade:!0,title:!0}));var l=a.dots?bn(848,504,a.dots,0):null;if(l&&e.appendChild(l),a.dots&&a.dots>1&&i){var s=function(e,t){var a,n={},r=t||[];for(a=0;a<r.length;a++){var i=r[a];i&&i.id&&(n[String(i.id)]=!0)}var o=[],l=e||[];for(a=0;a<l.length;a++){var s=l[a];s&&s.id&&(n[String(s.id)]||o.push(s))}return o}(a.pool&&a.pool.length>=a.dots?a.pool:n,n);if(s.length<2)return void(l&&(l.style.display="none"));var c=l?l.querySelectorAll(".bento-dot"):[],d=0,p=setInterval(function(){if(document.body.contains(e)&&document.body.contains(i)){d=(d+1)%a.dots;for(var t=0;t<c.length;t++)c[t].classList.toggle("is-active",t===d);var n=s[d%s.length];if(n){i._item=n,i._activate=function(){Gn(n)};var r=i.querySelector(".bento-img"),o=n.landscape||n.poster||"";r&&o&&(r.src=o,r.style.display="");var l=i.querySelector(".bento-title");l&&n.title&&(l.textContent=n.title)}}else clearInterval(p)},5e3)}}}function wn(e){if(!e)return!1;var t=c(e.row||""),a=c(e.title||e.alias||""),n=c((e.genres||[]).join(" "));return-1!==t.indexOf("novela")||-1!==t.indexOf("telenovela")||-1!==t.indexOf("turquia")||-1!==t.indexOf("turca")||-1!==t.indexOf("corean")||-1!==t.indexOf("korea")||-1!==t.indexOf("vida familiar")||-1!==t.indexOf("romantico")||-1!==n.indexOf("telenovela")||-1!==n.indexOf("soap")||-1!==a.indexOf("betty")||-1!==a.indexOf("gavilanes")||-1!==a.indexOf("senorita polvora")||-1!==a.indexOf("la promesa")||-1!==a.indexOf("valle salvaje")||-1!==a.indexOf("diomedes")}var Sn=/naruto|boruto|shippuden|dragon ball|one piece|bleach|shingeki|titan|kimetsu|demon slayer|jujutsu|kaisen|hero academia|boku no hero|death note|hunter x hunter|chainsaw|evangelion|evangerion|spy x family|solo leveling|frieren|dan da dan|dandadan|kaiju|pokemon|digimon|sailor moon|inuyasha|haikyuu|sword art|slime|doraemon|saint seiya|seinto seiya|caballeros del zodiaco|yu-gi-oh|fullmetal|kaguya|fairy tail|black clover|tokyo ghoul|tokyo revengers|re:zero|dr. stone|vinland|helluva|hasbin|gurren|kusuriya|kuroshitsuji|ao no hako|tensei|sasaki|hyouken|hotel inhumans|tsuihou|link click|overgeared|youjo senk|smiling friends|dinosaucers|jayce|centurions|gen: lock|shin seiki/i,xn=/mickey|dasher|duggee|curious george|incredibles|tinker bell|hermanastras|gungo/i;function Mn(e){if(!e)return!1;var t=c(e.title||e.alias||"");if(xn.test(t))return!1;if(-1!==t.indexOf("sirenita")||-1!==t.indexOf("spider-man")||-1!==t.indexOf("tadeo"))return!1;var a=c(e.category||""),n=c(e.row||""),r=c((e.genres||[]).join(" "));return-1!==a.indexOf("anime")||-1!==n.indexOf("anime")||-1!==n.indexOf("dragon ball")||-1!==r.indexOf("anime")||!!Sn.test(t)}var kn=/bebefinn|cocomelon|dbillions|cancion|infantil|nursery|pocoyo|plim plim|masha|baby|diana and roma|blippi|chuchu|paw patrol|patrulla canina|bluey|dora la exploradora|cleo y cuquin|cantajuego|toy cantando|gallina pintadita|pj masks|heroes en pijamas|thomas|looney tunes|scooby|mickey|supergatinhos|supergatitos|puppy dog pals|star vs|bob esponja|duggee|ninjago|gumball|fresh beat|tiro loco|mision disfraz|pingu|ozzy|princesa valiente|capitan calzoncillos|hotel transilvania|paranorman|coraline|los invencibles|tadeo|spidey|peppa/i;function _n(e){if(!e)return!1;if(Mn(e))return!1;var t=c(e.category||""),a=c(e.row||""),n=c((e.genres||[]).join(" ")),r=c(e.title||e.alias||"");return-1!==t.indexOf("infantil")||-1!==a.indexOf("kids")||-1!==a.indexOf("mickey")||-1!==a.indexOf("ninos")||-1!==a.indexOf("animacion clasica")||-1!==a.indexOf("pelicula de animacion")||-1!==a.indexOf("serie de animacion")||-1!==a.indexOf("en familia")||(-1!==n.indexOf("cartoon")||(-1!==n.indexOf("family")&&-1!==n.indexOf("animation")||!!kn.test(r)))}function Ln(e){if(!e)return!1;var t=c(e.category||""),a=c(e.kind||""),n=c(e.type||""),r=c(e.row||""),i=c(e.title||e.alias||"");if(!(-1!==t.indexOf("serie")||"serie"===a||"teleplay"===n||Boolean(e.seasons&&e.seasons.length)))return!1;if(wn(e))return!1;if(Mn(e))return!1;if(-1!==r.indexOf("disney")||-1!==r.indexOf("netflix")||-1!==r.indexOf("hbo")||-1!==r.indexOf("prime")||-1!==r.indexOf("apple")||-1!==r.indexOf("paramount")){if(/bebefinn|cocomelon|dbillions|cancion|nursery/i.test(i))return!1}else{if(_n(e))return!1;var o=c((e.genres||[]).join(" "));if(-1!==o.indexOf("animation")||-1!==o.indexOf("cartoon"))return!1}return!0}function Tn(e){var t,a=[],n={};if(!e)return u;var r=c(e);if("serie"===r||"series"===r){for(t=0;t<u.length;t++)u[t]&&u[t].id&&!n[u[t].id]&&Ln(u[t])&&(n[u[t].id]=!0,a.push(u[t]));return a.length?a:u}if("infantil"===r||"kids"===r){for(t=0;t<u.length;t++)u[t]&&u[t].id&&!n[u[t].id]&&_n(u[t])&&(n[u[t].id]=!0,a.push(u[t]));return a.length?a:u}if("anime"===r){for(t=0;t<u.length;t++)u[t]&&u[t].id&&!n[u[t].id]&&Mn(u[t])&&(n[u[t].id]=!0,a.push(u[t]));return a.length?a:u}if("novela"===r||"novelas"===r||"telenovela"===r){for(t=0;t<u.length;t++)u[t]&&u[t].id&&!n[u[t].id]&&wn(u[t])&&(n[u[t].id]=!0,a.push(u[t]));return a.length?a:u}if("pelicula"===r||"peliculas"===r||"movie"===r){for(t=0;t<u.length;t++)if(u[t]&&u[t].id&&!n[u[t].id]){var i=c(u[t].category||""),o=c(u[t].kind||""),l=c(u[t].type||"");-1===i.indexOf("pelicula")&&"pelicula"!==o&&"movie"!==l||wn(u[t])||(n[u[t].id]=!0,a.push(u[t]))}return a.length?a:u}for(t=0;t<u.length;t++)u[t]&&u[t].id&&!n[u[t].id]&&(-1!==c(u[t].category||"").split(",").indexOf(r)||u[t].kind&&-1!==c(u[t].kind).indexOf(r))&&(n[u[t].id]=!0,a.push(u[t]));return a.length?a:u}function En(e,t,n,r,o,l,s){if(!t||!t.length)return n;var c=n||772,d=a("div","kids-subtitle",r||"Catálogo");i(d,48,c,1824,40),e.appendChild(d),c+=54;var u,p,f=a("div","catalog-rail scrollable");i(f,48,c,1824,380),e.appendChild(f),f.style.width="1824px",f.style.height="380px",f.style.position="absolute",f.style.overflowX="auto",f.style.overflowY="hidden",f.style.whiteSpace="nowrap",f.style.scrollbarWidth="none",f.style.webkitOverflowScrolling="touch",f.classList.add("catalog-rail"),f.style.minWidth="1824px",t.length<=4&&f.classList.add("is-short-rail");var v=t.length>10||!(!o||!o.query),h=Math.min(t.length,10)+(v?1:0),g=function(e,t){if(t){var a=t.offsetLeft||0,n=t.offsetWidth||244,r=e.clientWidth||1824,i=e.scrollLeft||0,o=i;a<i+38?o=Math.max(0,a-38):a+n>i+r-38&&(o=Math.max(0,a+n-r+38)),o!==i&&St(e,o,null,200)}},m=function(e,t){g(e,t),kt(t)},y=function(e,t){return function(a){if("right"===a){if(t<h-1&&e.children[t+1])return m(e,e.children[t+1]),!0;if(e.children[0])return e.scrollLeft=0,St(e,0,null,240),m(e,e.children[0]),!0}else if("left"===a){if(t>0&&e.children[t-1])return m(e,e.children[t-1]),!0;if(et&&et[ee.tab])return kt(et[ee.tab]),!0}return!1}};for(u=Math.min(t.length,10),p=0;p<u;p++){var b=oa(t[p],264*p,0,244,360,{gold:!0});b._onMove=y(f,p),b._onFocus=function(e,t){return function(){g(e,t)}}(f,b),f.appendChild(b)}if(v){var C=a("div","poster gold focusable see-more");i(C,264*u,0,244,360),C.appendChild(a("div","see-more-dots","···")),C.appendChild(a("div","see-more-label","Ver más")),C.appendChild(a("div","see-more-count",o&&o.query?"Explorar catálogo":t.length+" títulos")),C._activate=function(){jn(r,t,o,l,s)},C._onMove=y(f,u),C._onFocus=function(){g(f,C)},f.appendChild(C)}return c+360+35}function Dn(e,t,n){if(!t||!t.length)return n;for(var r=[],o=0;o<t.length&&r.length<10;o++){var l=t[o];l&&l.id&&(l.position>=5||l.duration>0)&&r.push(l)}if(!r.length)return n;var s=n||772,c=a("div","kids-subtitle","Continuar viendo");i(c,48,s,1824,40),e.appendChild(c),s+=54;var d=a("div","catalog-rail scrollable");i(d,48,s,1824,380),e.appendChild(d),d.style.width="1824px",d.style.height="380px",d.style.position="absolute",d.style.overflowX="auto",d.style.overflowY="hidden",d.style.whiteSpace="nowrap",d.style.scrollbarWidth="none",d.style.webkitOverflowScrolling="touch",d.classList.add("catalog-rail"),d.style.minWidth="1824px",r.length<=4&&d.classList.add("is-short-rail");for(var u=t.length>10,p=r.length+(u?1:0),f=function(e,t){if(t){var a=t.offsetLeft||0,n=t.offsetWidth||244,r=e.clientWidth||1824,i=e.scrollLeft||0,o=i;a<i+38?o=Math.max(0,a-38):a+n>i+r-38&&(o=Math.max(0,a+n-r+38)),o!==i&&St(e,o,null,200)}},v=function(e,t){f(e,t),kt(t)},h=function(e,t){return function(a){if("right"===a){if(t<p-1&&e.children[t+1])return v(e,e.children[t+1]),!0;if(e.children[0])return e.scrollLeft=0,St(e,0,null,240),v(e,e.children[0]),!0}else if("left"===a){if(t>0&&e.children[t-1])return v(e,e.children[t-1]),!0;if(et&&et[ee.tab])return kt(et[ee.tab]),!0}return!1}},g=0;g<r.length;g++){var m=r[g],y=a("div","poster gold focusable history-rail-card");if(i(y,264*g,0,244,360),m.poster){var b=a("img","p-img");b.setAttribute("data-poster-src",m.poster),b.onerror=function(){if(this.src&&0===this.src.indexOf("https://")&&!this._httpFallback)return this._httpFallback=!0,void(this.src=this.src.replace("https://","http://"));this.style.display="none",y&&y.classList.add("is-img-error")},y.appendChild(b)}y.appendChild(a("div","p-shade"));var C=m.title||"Contenido";y.appendChild(a("div","p-title",C));var w=0;m.duration>0&&m.position>0?w=Math.min(100,Math.max(5,Math.round(m.position/m.duration*100))):m.position>0&&(w=25);var S=a("div","history-rail-bar"),x=a("div","history-rail-fill");x.style.width=(w||10)+"%",S.appendChild(x),y.appendChild(S);var M=m.series?(m.episodeNumber?"Ep. "+m.episodeNumber:"Episodio")+(m.position?" · "+Nr(m.position):""):m.position?Nr(m.position):"";M&&y.appendChild(a("div","history-rail-badge",M)),function(e){y._activate=function(){$i(e)}}(m),y._onMove=h(d,g),y._onFocus=function(e,t){return function(){f(e,t)}}(d,y),d.appendChild(y)}if(u){var k=a("div","poster gold focusable see-more");i(k,264*r.length,0,244,360),k.appendChild(a("div","see-more-dots","···")),k.appendChild(a("div","see-more-label","Ver historial")),k.appendChild(a("div","see-more-count",t.length+" títulos")),k._activate=function(){it="history",br(),Cr(1,!0)},k._onMove=h(d,r.length),k._onFocus=function(){f(d,k)},d.appendChild(k)}return s+360+35}var In=null,An=null;function On(){An&&(clearInterval(An),An=null),In&&In.parentNode&&In.parentNode.removeChild(In),In=null}function Pn(){if(In)try{var e=ee.playerItem&&(ee.playerItem.title||ee.playerItem.name)||J&&J[ee.channel]&&J[ee.channel].name||ee.playerTitle||"Emisión",t=ee.playerEpisode&&(ee.playerEpisode.number||ee.playerEpisode.title)?" (Ep. "+(ee.playerEpisode.number||ee.playerEpisode.title)+")":"",a="live"===ee.playerMode?"TV en Vivo (HLS)":"smooth"===ee.streamMode||"relay"===ee.streamMode?"Modo Fluido (fMP4 Relay 8795)":"Normal (Proxy Directo)",n=0;if(Fe&&Fe.buffered&&Fe.buffered.length>0){var r=Number(Fe.currentTime)||0,i=Number(Fe.buffered.end(Fe.buffered.length-1))||0;n=Math.max(0,i-r)}var o=Bl();o<0&&(o=0);var l=Fe&&Fe.videoWidth&&Fe.videoHeight?Fe.videoWidth+"x"+Fe.videoHeight:"Auto / En buffer",s=Fe?["0 (Vacío)","1 (Metadata)","2 (Cuadro actual)","3 (Suficiente)","4 (Buffer lleno)"][Fe.readyState]||Fe.readyState:"-",c=Fe?["0 (Vacío)","1 (Inactivo/OK)","2 (Cargando datos)","3 (Sin señal)"][Fe.networkState]||Fe.networkState:"-",d=n>=8?"#4ade80":n>=3?"#facc15":"#f87171",u='<div class="thud-header"><span class="thud-title">⚡ TELEMETRÍA XUPERTV</span><span class="thud-close-hint">[Tecla Azul / Back: Cerrar]</span></div><div class="thud-body"><div class="thud-row"><span class="thud-label">Canal / Título:</span> <span class="thud-val thud-highlight">'+String(e+t).slice(0,42)+'</span></div><div class="thud-row"><span class="thud-label">Modo reproducción:</span> <span class="thud-val">'+a+'</span></div><div class="thud-row"><span class="thud-label">Resolución video:</span> <span class="thud-val">'+l+'</span></div><div class="thud-row"><span class="thud-label">Buffer disponible:</span> <span class="thud-val" style="color:'+d+'; font-weight:bold;">'+n.toFixed(1)+' seg</span></div><div class="thud-row"><span class="thud-label">Frames descartados:</span> <span class="thud-val">'+o+'</span></div><div class="thud-row"><span class="thud-label">ReadyState:</span> <span class="thud-val">'+s+'</span></div><div class="thud-row"><span class="thud-label">NetworkState:</span> <span class="thud-val">'+c+'</span></div><div class="thud-row"><span class="thud-label">Anti-Censura DNS:</span> <span class="thud-val" style="color:#38bdf8;">DoH Anycast Activo</span></div></div>';In.innerHTML=u}catch(e){}}function qn(){if(In)On();else{var e=n("screen-player");e&&(In=a("div","telemetry-hud"),e.appendChild(In),Pn(),An=setInterval(Pn,800))}}var Nn={},Fn={},Rn=0;function Bn(e,t){var a=c(String(t||"")+" "+String(e||"")),n=/disney|netflix|hbo|prime|apple|paramount|hulu/.exec(a),r=/\b20[0-9][0-9]\b/.exec(a),i=/serie|series/.test(a)?"series":/pelicula|peliculas|movie|movies/.test(a)?"movies":"";return n?{query:n[0],scope:i}:r?{query:r[0],scope:i}:/marvel/.test(a)?{query:"marvel",scope:i}:/dragon ball/.test(a)?{query:"dragon ball",scope:i}:null}function Hn(e,t,a){var n=[],r={},i=function(e){for(var t=0;e&&t<e.length;t++){var i=e[t];i&&i.id&&!r[i.id]&&(("series"!==a||_(i))&&("movies"===a&&_(i)||(r[i.id]=!0,n.push(i))))}};return i(e),i(t),n}var Vn=null,Un="",zn=0;function jn(e,t,a,r,i){if(n("screen-section")){if(ee.sectionReturn=ee.focus,!r||!r.categories||!r.categories.length){var o=i||e||"Todos",l={};l[o]=t||[],r={sectionTitle:e||"Catálogo",categories:[o],categoryMap:l,categoryTitles:{}}}if(Vn=r,Un=i||r.categories&&r.categories[0]||e||"Todos",!r.categoryMap[Un]&&r.categories.length&&(Un=r.categories[0]),zn=0,Wn(),a&&a.query){var s=++Rn;!function(e,t,a){if(!e||!e.query)return a(t||[]);var n=e.query+":"+(e.scope||"all"),r=Nn[n];if(r)return a(r);if(Fn[n])Fn[n].push(a);else{Fn[n]=[a];var i=[],o=1,l=function(){var a=Hn(t||[],i,e.scope);Nn[n]=a;var r=Fn[n]||[];delete Fn[n];for(var o=0;o<r.length;o++)r[o](a)},s=function(){if(o>2)return l();U("search",{value:e.query,pageNum:o++},function(e,t){for(var a=!e&&t&&t.items?t.items:[],n=0;n<a.length;n++)i.push(a[n]);a.length?setTimeout(s,30):l()})};s()}}(a,t||[],function(e){"section"===ee.screen&&s===Rn&&Vn&&Vn.categoryMap[Un]&&(Vn.categoryMap[Un]=Hn(Vn.categoryMap[Un],e,a.scope),Wn())})}}}function Wn(){var e=n("screen-section");if(e){var t=Vn;if(t){var r=Un,o=t.categoryTitles&&t.categoryTitles[r]||r,l=t.sectionTitle||"Catálogo",s=t.categoryMap&&t.categoryMap[r]||[],c=Math.max(1,Math.ceil(s.length/10)),d=zn=Math.max(0,Math.min(c-1,zn||0)),u=10*d,p=Math.min(s.length,u+10),f=s.slice(u,p);e.innerHTML="";var v=a("div","section-breadcrumb",l+" › "+o);i(v,410,30,680,54),e.appendChild(v);var h=a("div","section-page-info",d+1+"/"+c+" · "+s.length+" títulos");i(h,1100,34,250,48),e.appendChild(h);var g=null,m=null;d>0&&(i(g=a("div","section-page-btn focusable","‹ Anterior"),1365,30,165,54),g._activate=function(){zn--,Wn()},e.appendChild(g)),d<c-1&&(i(m=a("div","section-page-btn focusable","Siguiente ›"),1545,30,175,54),m._activate=function(){zn++,Wn()},e.appendChild(m));var y=a("div","section-back focusable","‹ Volver");i(y,1735,30,145,54),y._activate=Xn,e.appendChild(y);var b=a("div","section-sidebar");i(b,40,32,340,1010),e.appendChild(b);var C=a("div","section-sidebar-btn focusable");C.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="14" cy="14" r="8.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M20.5 20.5L28 28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><span>Busca</span>',C._activate=function(){ee.searchReturn={screen:"section",focus:C},sr()},b.appendChild(C);var w=a("div","section-sidebar-btn focusable");w.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M4 8h24M8 16h16M12 24h8" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><circle cx="11" cy="8" r="3" fill="currentColor"/><circle cx="20" cy="16" r="3" fill="currentColor"/><circle cx="16" cy="24" r="3" fill="currentColor"/></svg><span>Filtrar</span>',w._activate=function(){lr(w)},b.appendChild(w);var x=a("div","section-cat-list");x.style.height="700px",b.appendChild(x);for(var M=function(e){if(e)if(x){var t=e.offsetTop||0,a=x.clientHeight||860;St(x,null,Math.max(0,t-Math.floor(a/2)+29),180)}else e.scrollIntoView&&e.scrollIntoView(!1)},k=[],_=t.categories||[],L=0,T=0;T<_.length;T++){var E=_[T],D=t.categoryTitles&&t.categoryTitles[E]||E,I=E===r;if(["TODO","PELÍCULAS","SERIES","ANIME","NOVELAS"].indexOf(String(D).toUpperCase())>=0)continue;I&&(L=T);var A=a("div","section-cat-item focusable"+(I?" is-selected":""),D);A._catKey=E,A._catIdx=T,k.push(A),x.appendChild(A)}var O=a("div","section-grid");i(O,410,95,1470,950),e.appendChild(O);var P=[];if(f.length)for(var q=0;q<f.length;q++){var N=f[q],F=q%5,R=Math.floor(q/5),B=300*F,H=455*R,V=a("div","section-explorer-card poster gold focusable");if(i(V,B,H,270,420),V._item=N,V._index=q,V._col=F,V._row=R,N.poster){var U=a("img","p-img");U.setAttribute("data-poster-src",N.poster),U.onerror=function(){if(this.src&&0===this.src.indexOf("https://")&&!this._httpFallback)return this._httpFallback=!0,void(this.src=this.src.replace("https://","http://"));this.style.display="none"},V.appendChild(U)}if(V.appendChild(a("div","p-shade")),N.score&&parseFloat(N.score)>0){var z=parseFloat(N.score).toFixed(1);V.appendChild(a("div","section-badge-score",z))}V.appendChild(a("div","section-badge-cc","CC"));var j=a("div","section-card-title",N.title||N.name||"Sin título");V.appendChild(j),V._activate=function(e){return function(){Gn(e)}}(N),O.appendChild(V),P.push(V)}else{var W=a("div","catalog-empty","No hay títulos disponibles en esta categoría.");i(W,0,100,1400,60),O.appendChild(W)}C._onMove=function(e){if("down"===e)return kt(w),!0;if("right"===e){if(P[0])return kt(P[0]),!0;if(y)return kt(y),!0}return!1},w._onMove=function(e){if("up"===e)return kt(C),!0;if("down"===e&&k[0])return kt(k[0]),M(k[0]),!0;if("right"===e){if(P[0])return kt(P[0]),!0;if(y)return kt(y),!0}return!1};for(var X=0;X<k.length;X++)(function(e,t){t._activate=function(){Un=t._catKey,zn=0,Wn()},t._onMove=function(t){return"up"===t?e>0&&k[e-1]?(kt(k[e-1]),M(k[e-1]),!0):(kt(w),!0):"down"===t?!(e<k.length-1&&k[e+1])||(kt(k[e+1]),M(k[e+1]),!0):"right"===t&&(P[0]?(kt(P[0]),!0):(kt(y),!0))}})(X,k[X]);for(var $=0;$<P.length;$++)(function(e,t){t._onMove=function(a){var n=t._col,r=t._row;if("left"===a){if(n>0&&P[e-1])return kt(P[e-1]),!0;var i=k[L]||k[0];return i?(kt(i),M(i),!0):(kt(C),!0)}return"right"===a?!(n<4&&e+1<P.length)||(kt(P[e+1]),!0):"up"===a?r>0&&P[e-5]?(kt(P[e-5]),!0):n>=3?m?(kt(m),!0):(kt(y),!0):g?(kt(g),!0):m?(kt(m),!0):(kt(y),!0):"down"===a&&(0!==r||!P[e+5]||(kt(P[e+5]),!0))}})($,P[$]);y._onMove=function(e){if("down"===e){var t=P[4]||P[P.length-1]||P[0];return t?(kt(t),!0):(kt(C),!0)}return"left"===e&&(m?(kt(m),!0):g?(kt(g),!0):(kt(C),!0))},g&&(g._onMove=function(e){if("down"===e){var t=P[2]||P[0];if(t)return kt(t),!0}return"right"===e?m?(kt(m),!0):(kt(y),!0):"left"===e&&(kt(C),!0)}),m&&(m._onMove=function(e){if("down"===e){var t=P[3]||P[0];if(t)return kt(t),!0}return"right"===e?(kt(y),!0):"left"===e&&(g?(kt(g),!0):(kt(C),!0))}),k[L]&&setTimeout(function(){M(k[L])},50),qt("section"),kt(P[0]||k[L]||y),ta()}}}function Xn(){Rn++,qt("home");var e=ee.sectionReturn;e&&Ct(e)?kt(e):et[ee.tab]&&kt(et[ee.tab])}function $n(e,t,a,n){if(!t||!t.length)return a;var r,i,o,l,s,c=a||860,d={};if((n=n||{}).bentoItems&&n.bentoItems.length)for(r=0;r<n.bentoItems.length;r++)n.bentoItems[r]&&n.bentoItems[r].id&&(d[String(n.bentoItems[r].id)]=!0);var u=[];if(n.popularTitle){var p=t.slice().sort(function(e,t){var a=parseFloat(e&&e.score)||0;return(parseFloat(t&&t.score)||0)-a}),f=[];for(i=0;i<p.length&&f.length<40;i++){var v=p[i];v&&v.id&&f.push(v)}u=f}var h={},g=[];for(o=0;o<t.length;o++){var m=t[o];if(m){var y=m.row?String(m.row).trim():"";y&&"all"!==y.toLowerCase()&&"todas"!==y.toLowerCase()&&"todos"!==y.toLowerCase()&&(h[y]||(h[y]=[],g.push(y)),h[y].push(m))}}for(var b=[],C=[],w=0;w<g.length;w++)/^2026$/i.test(String(g[w]).trim())||/novedad/i.test(String(g[w]))?b.push(g[w]):C.push(g[w]);b.length&&C.length>3&&(g=C.slice(0,3).concat(b,C.slice(3)));var S={"2026 Peliculas teatrales":"Estrenos en cartelera",2026:"Novedades 2026","Novedades 2025":"Novedades y estrenos 2025","Estrenos en cartelera":"Estrenos en cartelera","Máscara perfecta":"Máscara perfecta (Especial)","Asesino en serie":"Suspense y asesinos en serie","Películas TOP15 clasificadas":"Películas TOP 15","Dramas clasificados TOP15":"Series y dramas TOP 15","HBO Movie":"Películas HBO","Prime Video Movie":"Películas Prime Video","Apple TV+ Movie":"Películas Apple TV+","Paramount + Movie":"Películas Paramount+","Hulu Movie":"Películas Hulu","Netflix Movie":"Películas Netflix","Disney Movie":"Películas Disney","Netflix Series":"Series Netflix","Disney Series":"Series Disney","HBO Series":"Series HBO","Prime Video Series":"Series Prime Video","Apple TV+ Series":"Series Apple TV+","Paramount + Series":"Series Paramount+","Hulu Series":"Series Hulu","TV Series":"Series de televisión","Series de televisión":"Series de televisión","Serie Turquía":"Series turcas","Drama Coreano":"Dramas coreanos (K-Drama)",Telenovelas:"Telenovelas populares","Vida familiar famosa":"Familias famosas y dramas","Acción":"Acción y aventura",Comedia:"Comedias destacadas",Horror:"Terror y horror",Drama:"Dramas y romance",Dramas:"Dramas destacados",Aventuras:"Aventura y acción","Ciencia ficción":"Ciencia ficción y fantasía",Suspenso:"Suspense y misterio",Crimen:"Crimen y policíaco",Familia:"Películas en familia",Fantastico:"Fantasía épica","Romántico":"Romance y drama","Animación Clásica":"Animación clásica","Película de Animación":"Películas de animación","Serie de Animación":"Series animadas","Dragon Ball Collection":"Colección Dragon Ball","Colección de Marvel":"Colección Marvel","Coalition for DC":"Universo DC","Anime Asiático":"Anime asiático","Anime Europeo y Americano":"Anime internacional","Película de Anime":"Películas de anime","Serie de Anime":"Series de anime"},x=!1,M=n&&n.sectionTitle||"Catálogo",k=[],_={},L={};for(var T in S)L[T]=S[T];for(var E=0;E<g.length;E++){var D=g[E];k.push(D),_[D]=h[D]||[]}if(t&&t.length){var I="All";-1===k.indexOf(I)&&k.push(I),_[I]=t,L[I]="All"}var A={sectionTitle:M,categories:k,categoryMap:_,categoryTitles:L};n&&"Destacados"===n.sectionTitle&&ne&&ne.history&&ne.history.length&&(c=Dn(e,ne.history,c)),u.length&&(c=En(e,u,c,n.popularTitle,Bn(n.popularTitle,""),A,n.popularTitle));var O=0,P=[];for(l=0;l<g.length&&O<13;l++){var q=g[l],N=h[q];if(N&&N.length)if(N.length<3)for(s=0;s<N.length;s++)P.push(N[s]);else N.length&&(c=En(e,N,c,S[q]||q,Bn(S[q]||q,q),A,q),x=!0,O++)}if(P.length&&O<13){var F=[];for(s=0;s<P.length&&F.length<60;s++)F.push(P[s]);F.length&&(c=En(e,F,c,n.fallbackRow||"Más títulos del catálogo",null,A,n.fallbackRow||"Más títulos"),x=!0)}return x||(c=function(e,t,a,n){return En(e,t,a,n||"Catálogo")}(e,t,c,n.defaultTitle||"Catálogo")),c}function Gn(e){if(ee.resumePosition=0,ee.detail=e,ee.detailReturn={screen:ee.screen,focus:ee.focus},ee.detailRange=0,ee.detailSeason=0,ee.detailEpisode=null,e.seasons&&e.seasons.length)for(var t=0;t<e.seasons.length;t++)if(e.seasons[t].id===e.id){ee.detailSeason=t;break}e.episodes&&e.episodes.length&&(ee.detailEpisode=e.episodes[0]),Xi(e),vo(),po(e),mo(e),Yn(e),qt("detail"),Oe||gl(),ns();var a=n("screen-player");a&&(a.classList.remove("is-mini"),a.classList.remove("is-active"));var r=we?we.querySelector(".focusable"):null;!r&&Se&&(r=Se.querySelector(".focusable")),r&&kt(r),e._detailsLoaded||G(e,function(e){e&&"detail"===ee.screen&&ee.detail===e&&(Xi(e),Yn(e))})}function Jn(e){return e?e.replace(/\s*(?:T\d+|S\d+|Temporada\s*\d+|Season\s*\d+).*$/i,"").trim().toLowerCase():""}function Kn(e){var t=String(e||"").replace(/^\s+|\s+$/g,""),a=c(t);return!(!t||"—"===t||"-"===t||"n/a"===a||"sin datos"===a)}function Qn(){if("detail"===ee.screen){var e=n("screen-detail");if(!(ee.focus&&e&&e.contains(ee.focus))){var t=we&&we.querySelector(".focusable")||null;!t&&Se&&(t=Se.querySelector(".focusable")),t&&kt(t)}}}function Yn(e){(ee.channelsOpen||qe&&qe.classList.contains("is-active"))&&Ws(),be=n("detail-left"),Ce=n("detail-player"),we=n("detail-buttons"),Se=n("detail-bottom"),r(be),r(we),r(Se),r(Ce);var i=e.landscape||e.poster||"",o=n("screen-detail");o&&(i?(o.style.backgroundImage='radial-gradient(circle at 75% 25%, rgba(15,15,15,0.45) 0%, rgba(10,10,10,0.92) 65%, #0a0a0a 100%), linear-gradient(180deg, rgba(10,10,10,0.85) 0%, #0a0a0a 100%), url("'+i+'")',o.style.backgroundSize="cover",o.style.backgroundPosition="center right"):(o.style.backgroundImage="none",o.style.backgroundColor="#0a0a0a"));var l=Kn(e.director),s=Kn(e.actors),c=a("div","detail-titlewrap");if(c.appendChild(a("div","detail-title",e.title)),e.score){var d=a("div","detail-score");d.innerHTML='<span class="detail-score-star">'+t(!0)+"</span> "+e.score,c.appendChild(d)}be.appendChild(c);var p=a("div","detail-meta"),f=e.year&&"—"!==e.year?e.year:e.releaseDate?String(e.releaseDate).substring(0,4):"";f&&p.appendChild(a("span","detail-badge detail-badge-year",f));var v=e.duration&&"—"!==e.duration?e.duration:"";if(v){var h=a("span","detail-badge detail-badge-duration");h.innerHTML='<span class="detail-badge-icon"><svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 9v7l5 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></span> '+v,p.appendChild(h)}var g=a("span","detail-badge detail-badge-quality","4K UHD");if(p.appendChild(g),e.country&&"—"!==e.country&&p.appendChild(a("span","detail-badge detail-badge-country",e.country)),be.appendChild(p),e.tagline&&"—"!==e.tagline&&e.tagline!==e.title&&be.appendChild(a("div","detail-tagline",e.tagline)),_(e)){var m=0,y=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");if(y&&(m=parseInt(y[1],10)||0),!m&&e.seasons&&e.seasons.length){var b=e.seasons[ee.detailSeason]||e.seasons[0];m=b&&b.number||1}m||(m=1);var C=e.updateCount||e.volumeCount||(e.episodes?e.episodes.length:0);C&&be.appendChild(a("div","detail-update","Temporada "+m+"  ·  "+C+" Episodios"))}for(var w=a("div","detail-genres"),S=0;S<(e.genres||[]).length;S++){var x=a("div","chip",e.genres[S]);w.appendChild(x)}be.appendChild(w);var M=a("div","detail-synopsis"),k=a("div","text",e.synopsis||"Sin sinopsis disponible.");if(M.appendChild(k),e.synopsis&&e.synopsis.length>120){var L=a("span","detail-more focusable","Más");L._activate=function(){var e=n("screen-detail");if(e){var t=!e.classList.contains("is-synopsis-open");e.classList.toggle("is-synopsis-open",t),L.textContent=t?"Menos":"Más"}},M.appendChild(L)}if(be.appendChild(M),l||s){var T=a("div","detail-credits-block");if(l){var E=a("div","detail-row");E.appendChild(a("span","label","Director : ")),E.appendChild(a("span","val",e.director)),T.appendChild(E)}if(s){var D=a("div","detail-row");D.appendChild(a("span","label","Reparto : ")),D.appendChild(a("span","val",e.actors)),T.appendChild(D)}be.appendChild(T)}if(Ce){r(Ce),Ce.style.display="",Ce.className="detail-player focusable";var I=i||e.poster||"";if(I){var A=a("img","detail-player-poster");A.src=I,A.alt=e.title||"",Ce.appendChild(A)}var O=a("div","detail-player-center-btn");O.innerHTML='<span class="detail-player-icon"><svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M11 6.5l15 9.5-15 9.5z" fill="currentColor"/></svg></span><span class="detail-player-label">Ver en grande</span>',Ce.appendChild(O),Ce._activate=function(){us(e,ee.detailEpisode)},Ce._onMove=function(e){if("left"===e){var t=we?we.querySelector(".focusable.is-focused")||we.querySelector(".focusable:last-child")||we.querySelector(".focusable"):null;return!!t&&(kt(t),!0)}if("down"===e){var a=Se?Se.querySelector(".detail-season-btn.is-selected")||Se.querySelector(".detail-season-btn")||Se.querySelector(".detail-episode.is-playing")||Se.querySelector(".detail-episode")||Se.querySelector(".poster")||_t(Se):null;return!!a&&(kt(a),!0)}return!1}}var P=[{glyph:"play",label:"Reproducir",kind:"fullscreen"},{glyph:"audio",label:"Idioma",kind:"language"},{glyph:"star",label:"Favorito",kind:"favorite"},{glyph:"back",label:"Regresar",kind:"back"}];_(e)&&P.push({glyph:"bell",label:"Avisos",kind:"subscribe"});for(var q=function(e){return"play"===e?'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M11 6.5l15 9.5-15 9.5z" fill="currentColor"/></svg>':"audio"===e?'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><rect x="3" y="6" width="26" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 19h6M18 19h6M8 14h4M16 14h8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>':"star"===e?t(!0):"back"===e?'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M14 7l-9 9 9 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 16h22" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>':"bell"===e?'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M16 4a7 7 0 0 0-7 7v5l-2.5 4.5h19L23 16v-5a7 7 0 0 0-7-7z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M13 24a3 3 0 0 0 6 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>':'<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M5 23a12 12 0 1 1 22 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M16 23l6-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="23" r="2.2" fill="currentColor"/></svg>'},N=0;N<P.length;N++){var F=a("div","detail-btn focusable"),R=a("span","detail-btn-icon");R.innerHTML=q(P[N].glyph),F.appendChild(R),F.appendChild(a("span","detail-btn-label",P[N].label)),F._kind=P[N].kind,"favorite"===P[N].kind&&ee.favs[String(e.id)]&&(F.classList.add("is-selected"),F.querySelector(".detail-btn-label").textContent="En favoritos"),F._activate=function(e,t){return function(){if("fullscreen"===e)us(t,ee.detailEpisode);else if("language"===e)Ko(t);else if("favorite"===e){var a=le(t);this.classList.toggle("is-selected",a);var n=this.querySelector(".detail-btn-label");n&&(n.textContent=a?"En favoritos":"Favorito")}else if("back"===e)Rt();else if("subscribe"===e){this.classList.toggle("is-selected");var r=this.querySelector(".detail-btn-label");r&&(r.textContent=this.classList.contains("is-selected")?"Avisos activos":"Avisos")}}}(P[N].kind,e),F._onMove=function(e){if("down"===e){var t=Se?Se.querySelector(".detail-season-btn.is-selected")||Se.querySelector(".detail-season-btn")||Se.querySelector(".detail-episode.is-playing")||Se.querySelector(".detail-episode")||Se.querySelector(".poster")||_t(Se):null;return!!t&&(kt(t),!0)}if("right"===e){var a=this.nextElementSibling;if(a&&a.classList.contains("focusable"))return kt(a),!0;if(Ce&&Ce.classList.contains("focusable"))return kt(Ce),!0}if("left"===e){var n=this.previousElementSibling;if(n&&n.classList.contains("focusable"))return kt(n),!0}return!1},we.appendChild(F)}var B=a("div","detail-btn detail-smooth-toggle focusable"),H=a("span","detail-btn-icon");H.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M5 23a12 12 0 1 1 22 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M16 23l6-7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="23" r="2.2" fill="currentColor"/></svg>',B.appendChild(H);var V=a("span","detail-btn-label","smooth"===ee.streamMode?"Fluido: Sí":"Fluido: No");B.appendChild(V),B._activate=function(){fo(e,"smooth"!==ee.streamMode),V.textContent="smooth"===ee.streamMode?"Fluido: Sí":"Fluido: No"},B._onMove=function(e){if("down"===e){var t=Se?Se.querySelector(".detail-season-btn.is-selected")||Se.querySelector(".detail-season-btn")||Se.querySelector(".detail-episode.is-playing")||Se.querySelector(".detail-episode")||Se.querySelector(".poster")||_t(Se):null;return!!t&&(kt(t),!0)}if("right"===e)return!(!Ce||!Ce.classList.contains("focusable"))&&(kt(Ce),!0);if("left"===e){var a=this.previousElementSibling;if(a&&a.classList.contains("focusable"))return kt(a),!0}return!1},we.appendChild(B),function(e){var t=e.seasons&&e.seasons.length>1||e._catalogSeasons&&e._catalogSeasons.length>1,n=!t&&(1===ee.tab||"movie"===e.type||"película"===e.kind||"pelicula"===e.category),r=t||!n&&_(e)&&(e.episodes&&e.episodes.length>1||e.seasons&&e.seasons.length>1),i=r&&e.episodes?e.episodes:[],o=r&&i.length>1,l=Zn(i.length);ee.detailRange>=l.length&&(ee.detailRange=0);var s=t||r&&e.seasons&&e.seasons.length>1,c=!s&&o&&i.length>20,d=null,p=null;if(s){(!e.seasons||e.seasons.length<2)&&(e.seasons=e._catalogSeasons||e.seasons),p=a("div","detail-seasons-rail scrollable");for(var f=0;f<e.seasons.length;f++)(function(t){var n=e.seasons[t],r=a("div","detail-season-btn focusable"+(t===ee.detailSeason?" is-selected":""),"Temporada "+(n.number||t+1));r._seasonIdx=t,r._onFocus=function(){if(p){var e=p.scrollLeft,t=p.clientWidth,a=r.offsetLeft,n=r.offsetWidth;a<e+40?St(p,Math.max(0,a-40),null,180):a+n>e+t-40&&St(p,a+n-t+40,null,180)}},r._activate=function(){ee.detailSeason!==t&&(ee.detailSeason=t,ee.detailRange=0,ee.detailEpisode=null,rs("Cargando temporada…"),U("detail",{contentId:n.id},function(a,r){if(!a&&r&&!1!==r.returnValue){var i=e.seasons&&e.seasons.length>1?e.seasons:e._catalogSeasons,o=e._catalogSeasons;r.item&&$(e,r.item),o&&(e._catalogSeasons=o),i&&i.length&&(e.seasons=i,e.kind="serie",e.type="teleplay"),e.episodes=r.episodes||[],e.seasonId=n.id,n._episodes=e.episodes,ee.detailEpisode=e.episodes[0]||null}Yn(e);var l=Se?Se.querySelector(".detail-seasons-rail"):null,s=l?l.children[t]:null;s&&kt(s)}))},r._onMove=function(a){if("left"===a)return!(t>0&&p.children[t-1])||(kt(p.children[t-1]),!0);if("right"===a)return!(t<e.seasons.length-1&&p.children[t+1])||(kt(p.children[t+1]),!0);if("down"===a){var n=Se?Se.querySelector(".detail-episode.is-playing")||Se.querySelector(".detail-episode"):null;return!n||(kt(n),!0)}if("up"===a){var r=we?we.querySelector(".detail-btn"):null;return!r||(kt(r),!0)}return!1},p.appendChild(r)})(f);Se.appendChild(p)}if(c){d=a("div","detail-ranges scrollable");for(var v=0;v<l.length;v++)(function(t){var n=a("div","detail-range focusable"+(t===ee.detailRange?" is-selected":""),l[t].start+1+"-"+l[t].end);n._onFocus=function(){if(d){var e=d.scrollLeft,t=d.clientWidth,a=n.offsetLeft,r=n.offsetWidth;a<e+40?St(d,Math.max(0,a-40),null,180):a+r>e+t-40&&St(d,a+r-t+40,null,180)}},n._activate=function(){er(t,e)},n._onMove=function(e){if("left"===e)return!(t>0&&d.children[t-1])||(kt(d.children[t-1]),!0);if("right"===e)return!(t<l.length-1&&d.children[t+1])||(kt(d.children[t+1]),!0);if("up"===e){var a=we?we.querySelector(".detail-btn.is-focused")||we.querySelector(".detail-btn"):null;return!a||(kt(a),!0)}if("down"===e){var n=Se?Se.querySelector(".detail-episodes"):null,r=n?n.querySelector(".detail-episode.is-playing")||n.children[0]:null;return!r||(kt(r),!0)}return!1},d.appendChild(n)})(v);Se.appendChild(d)}if(o){for(var h=c&&l[ee.detailRange]||{start:0,end:i.length},g=a("div","detail-episodes scrollable"),m=h.start;m<h.end;m++)(function(t,n,r){var i=a("div","detail-episode focusable"+(ee.detailEpisode&&(ee.detailEpisode.id===t.id||ee.detailEpisode===t)?" is-playing":"")),o=void 0!==t.number&&null!==t.number?String(t.number):String(r+1);i.appendChild(a("span","ep-num",o)),i._ep=t,i._activate=function(){us(e,t)},i._onFocus=function(){if(g){var e=g.scrollLeft,t=g.clientWidth,a=i.offsetLeft,n=i.offsetWidth;a<e+40?St(g,Math.max(0,a-40),null,180):a+n>e+t-40&&St(g,a+n-t+40,null,180)}},i._onMove=function(t){if("left"===t){if(n>0&&g.children[n-1])return kt(g.children[n-1]),!0;if(c&&ee.detailRange>0){er(ee.detailRange-1,e);var a=Se?Se.querySelector(".detail-episodes"):null,r=a?a.children[a.children.length-1]:null;return r&&kt(r),!0}return!0}if("right"===t){if(n<h.end-h.start-1&&g.children[n+1])return kt(g.children[n+1]),!0;if(c&&ee.detailRange+1<l.length){er(ee.detailRange+1,e);var i=Se?Se.querySelector(".detail-episodes"):null,o=i?i.children[0]:null;return o&&kt(o),!0}return!0}if("up"===t){if(c){var s=Se?Se.querySelector(".detail-ranges"):null,d=s?s.querySelector(".detail-range.is-selected")||s.children[ee.detailRange]||s.children[0]:null;if(d)return kt(d),!0}var u=Se?Se.querySelector(".detail-season-btn.is-selected")||Se.querySelector(".detail-season-btn")||Se.querySelector(".detail-range.is-selected")||Se.querySelector(".detail-range")||Se.querySelector(".detail-season"):null;if(u)return kt(u),!0;var p=we?we.querySelector(".detail-btn.is-focused")||we.querySelector(".detail-btn"):null;return!p||(kt(p),!0)}if("down"===t){var f=Se?Se.querySelector(".detail-grid"):null,v=f?f.querySelector(".poster")||_t(f):null;return!v||(kt(v),!0)}return!1},g.appendChild(i)})(i[m],m-h.start,m);Se.appendChild(g)}var y=o?210:240,b=o?295:345,C=o?370:450,w=y<=210,S=o?s?136:76:s?72:10,x=S+42,M=a("div","detail-related","Quizás te guste");M.style.top=S+"px",M.style.fontSize="30px",M.style.height="36px",Se.appendChild(M);var k=a("div","detail-grid scrollable");k.style.top=x+"px",k.style.height=C+20+"px";for(var L=function(e,t,a){if(a=a||10,!e||!t||!t.length)return[];var n=Jn(e.title||""),r=[];if(e.genres&&e.genres.length)for(var i=0;i<e.genres.length;i++){var o=String(e.genres[i]||"").toLowerCase().trim();o&&r.push(o)}for(var l=String(e.category||"").toLowerCase(),s=String(e.country||"").toLowerCase().trim(),c=l.indexOf("anime")>=0||r.indexOf("anime")>=0||/jap[oó]n|japan|tokyo/i.test(s),d=_(e),u=[],p=0;p<t.length;p++){var f=t[p];if(f&&f.id!==e.id&&(!n||Jn(f.title||"")!==n)){var v=0,h=String(f.category||"").toLowerCase(),g=[];if(f.genres&&f.genres.length)for(var m=0;m<f.genres.length;m++){var y=String(f.genres[m]||"").toLowerCase().trim();y&&g.push(y)}var b=String(f.country||"").toLowerCase().trim(),C=_(f),w=h.indexOf("anime")>=0||g.indexOf("anime")>=0||/jap[oó]n|japan|tokyo/i.test(b);c?w?v+=600:g.indexOf("animación")>=0||g.indexOf("animation")>=0?v-=100:v-=800:w&&(v-=200),d===C?v+=250:v-=250,s&&b&&(s.indexOf(b)>=0||b.indexOf(s)>=0)&&(v+=150);for(var S=0;S<g.length;S++)r.indexOf(g[S])>=0&&(v+=90);(v+=6*(parseFloat(f.score)||0))>0&&u.push({item:f,score:v})}}u.sort(function(e,t){return t.score-e.score});for(var x=[],M={},k=0;k<u.length&&x.length<a;k++){var L=u[k].item;M[L.id]||(M[L.id]=!0,x.push(L))}return x}(e,u,10),T=0;T<L.length;T++){var E=L[T];E&&function(e,t){var n=a("div","cell");n.style.width=y+"px",n.style.height=C+"px";var r=oa(e,0,0,y,b,{gold:!0});r._onFocus=function(){if(k){var e=k.scrollLeft,t=k.clientWidth,a=n.offsetLeft,r=n.offsetWidth;a<e+40?St(k,Math.max(0,a-40),null,180):a+r>e+t-40&&St(k,a+r-t+40,null,180)}},r._onMove=function(e){if("up"===e){if(o){var a=Se?Se.querySelector(".detail-episode.is-playing")||Se.querySelector(".detail-episode"):null;if(a)return kt(a),!0}else{var n=we?we.querySelector(".detail-btn.is-focused")||we.querySelector(".detail-btn"):null;if(n)return kt(n),!0}return!0}if("down"===e)return!0;if("left"===e){if(t>0&&k.children[t-1]){var r=k.children[t-1].querySelector(".poster");if(r)return kt(r),!0}return!0}if("right"===e){if(t<L.length-1&&k.children[t+1]){var i=k.children[t+1].querySelector(".poster");if(i)return kt(i),!0}return!0}return!1},n.appendChild(r);var i=a("div","d-name",e.title);i.style.top=b+6+"px",i.style.height=w?"50px":"64px",i.style.fontSize=w?"22px":"23px",i.style.lineHeight=w?"25px":"29px",n.appendChild(i),k.appendChild(n)}(E,T)}Se.appendChild(k)}(e)}function Zn(e){for(var t=[],a=0;a<e;a+=20)t.push({start:a,end:Math.min(e,a+20)});return t}function er(e,t){ee.detailRange=e,Yn(t);var a=Se.querySelector(".detail-range.is-selected");a&&kt(a)}window.openMovieDetail=Gn;var tr=null;function ar(){if(Ot&&Ot.isOpen("seasonPopup"))Ot.close("seasonPopup");else{tr&&tr.parentNode&&tr.parentNode.removeChild(tr),tr=null;var e=Se?Se.querySelector(".season-arrow"):null;e&&e.classList.remove("is-open")}}function nr(){xe=n("search-keyboard"),Me=n("search-hot"),ke=n("search-results"),_e=n("search-empty"),Le=n("search-hot-grid"),Te=n("search-result-grid"),De=n("search-nav"),r(xe),r(Le),r(Te),ke&&ke.classList.add("scrollable"),(Ee=a("input","kb-edit focusable")).type="text",Ee.id="kb-edit-input",Ee.placeholder="Buscar películas, series, actores…",Ee.autocomplete="off",Ee.spellcheck=!1,Ee.readOnly=!1,Ee.value=ee.searchQuery||"",Ee.oninput=function(){pr(Ee.value)},Ee.onchange=function(){pr(Ee.value)},Ee.onkeydown=function(e){var k=e.keyCode||e.which;if(13===k){try{Ee.blur()}catch(e){}vr();var t=_t(Te)||n("search-suggestions")&&_t(n("search-suggestions"));t&&kt(t),e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation();return}if(27===k){try{Ee.blur()}catch(e){}return}if(38!==k&&40!==k)e.stopPropagation&&e.stopPropagation()},Ee._activate=function(){kt(Ee);try{Ee.focus()}catch(e){}},Ee.onclick=function(e){e&&e.stopPropagation&&e.stopPropagation(),kt(Ee);try{Ee.focus()}catch(e){}return!0},Ee._onMove=function(e){if("down"===e){var t=xe?xe.querySelector(".kb-action.focusable")||at&&at[0]:null;if(t)return kt(t),!0}if("right"===e){var a=Me&&Me.querySelector(".search-hot-refresh")||ke&&_t(ke)||Me&&_t(Me);if(a)return kt(a),!0}return!1},xe.appendChild(Ee);for(var e=a("div","kb-actions"),t=[{cls:"switch",w:100.5},{cls:"clear",w:100.5},{cls:"del",w:100.5},{cls:"go",w:120}],i=0;i<t.length;i++){var o=a("div","kb-action focusable "+t[i].cls);if("go"===t[i].cls)o.textContent="Buscar";else{var l=a("div","ico");"switch"===t[i].cls?(l.className="ico ico-switch",l.textContent="123"):"clear"===t[i].cls?l.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M11.5 11.5l9 9M20.5 11.5l-9 9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>':l.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 7h10a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H12L4.5 16.7a1 1 0 0 1 0-1.4z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M15 12.5l6 7M21 12.5l-6 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',o.appendChild(l)}o.style.width=t[i].w+"px",o._kind=t[i].cls,o._activate=function(e){return function(){"switch"===e?yr():"clear"===e?pr(""):"del"===e?pr(ee.searchQuery.slice(0,-1)):vr()}}(t[i].cls),e.appendChild(o)}xe.appendChild(e),at=[];for(var s=[["A","Á","B","C","D","E","É"],["F","G","H","I","Í","J","K"],["L","M","N","Ñ","O","Ó","P"],["Q","R","S","T","U","Ú","Ü"],["V","W","X","Y","Z"," "]],c=0;c<s.length;c++){var d=a("div","kb-row");d.style.top=264+88.5*c+"px";for(var u=0;u<s[c].length;u++){var p=a("div","kb-key focusable"+(" "===s[c][u]?" space":"")," "===s[c][u]?"":s[c][u]);p._char=s[c][u],p._activate=function(e){return function(){pr(ee.searchQuery+e)}}(s[c][u]),Ht(p),d.appendChild(p),at.push(p)}xe.appendChild(d)}var f=a("div","kb-feedback focusable","Inicio");f._activate=function(){try{fr()}catch(e){}try{qt("home");var t=et&&et[0];t&&kt(t)}catch(e){}},Ht(f),xe.appendChild(f);var v=document.querySelector(".search-hot-refresh");v&&(v.classList.add("focusable"),v._activate=function(){dr(),Qa("Catálogo popular actualizado")},Ht(v)),dr(),ke.classList.remove("is-active"),_e.classList.remove("is-active"),Me.classList.remove("is-hidden"),ur()}function rr(e,t){var n=a("div","search-cell");return i(n,t%5*246,437*Math.floor(t/5),246,437),n.appendChild(oa(e,0,0,222,329,{gold:!0})),n.appendChild(a("div","s-name",e.title)),n}function ir(e){if(window.DialogManager&&window.DialogManager.isOpen("catalogFilter"))window.DialogManager.close("catalogFilter",!!e);else{var t=ut;ut=null,t&&t.parentNode&&t.parentNode.removeChild(t);var a=pt;if(pt=null,!e)if(a&&Ct(a))kt(a);else if(a)kt(a);else if("section"===ee.screen){var r=n("screen-section");r&&kt(r.querySelector(".section-sidebar-btn")||r)}}}function or(e){var t="",a=[],n="";"string"==typeof e&&0===e.indexOf("genre:")&&(t=String(e.slice(6)||"").trim());for(var r=0;r<u.length;r++){var i=u[r];if(i)if(t){for(var o=i.genres||[],l=!1,s=0;s<o.length;s++)if(c(String(o[s]||"").trim())===c(t)){l=!0;break}l&&a.push(i)}else{var d=c((i.kind||"")+" "+(i.category||"")+" "+(i.genres||[]).join(" ")),p=_(i);("movies"===e?!p:"series"===e?p:"anime"===e?-1!==d.indexOf("anime")||-1!==d.indexOf("animacion"):"novels"!==e||(-1!==d.indexOf("novela")||-1!==d.indexOf("telenovela")))&&a.push(i)}}t?n="Género: "+t:"movies"===e?n="Películas":"series"===e?n="Series":"anime"===e?n="Anime":"novels"===e&&(n="Novelas"),ir(!0);var f=t?"Género: "+t:n||"Catálogo",v=t||n||"Filtrado",h={};h[v]=a,jn(f,a,null,{sectionTitle:f,categories:[v],categoryMap:h,categoryTitles:{},allContextItems:a,sourceTab:ee.tab},v),Qa(a.length?a.length+" títulos en "+f:"No hay títulos en este filtro")}function lr(e){if(ut)ir();else{var t=a("div","catalog-filter-dialog"),r=a("div","catalog-filter-card"),i=a("div","catalog-filter-title","Filtrar catálogo"),o=a("div","catalog-filter-sub","Elige un género"),d=a("div","catalog-filter-section-label","Género"),p=a("div","catalog-filter-genres"),f=[],v=[],g={},m=[];pt=e||ee.focus,t.appendChild(r),r.appendChild(i),r.appendChild(o);for(var y=0;y<u.length;y++){var b=u[y];if(b)for(var C=b.genres||[],w=0;w<C.length;w++){var S=String(C[w]||"").trim(),x=c(S);S&&"sin clasificar"!==x&&!g[x]&&(/^(19|20)\d{2}$/.test(S)||(g[x]=S,m.push(S)))}}m.sort(function(e,t){return e<t?-1:e>t?1:0});r.appendChild(d),r.appendChild(p);for(var k=function(e,t){if(e&&t){var a=t.offsetTop,n=a+t.offsetHeight,r=e.scrollTop,i=r+e.clientHeight;a<r+12?St(e,null,Math.max(0,a-12),180):n>i-12&&St(e,null,n-e.clientHeight+12,180)}},_=0;_<m.length;_++)(function(e,t){var n=a("button","catalog-filter-option catalog-filter-genre focusable",e);n._activate=function(){or("genre:"+e)},n._onFocus=function(){k(p,n)},n._onMove=function(e){return"left"===e&&t%5>0?(kt(v[t-1]),!0):"right"===e&&t%5<4&&v[t+1]?(kt(v[t+1]),!0):"up"===e?t-5>=0?(kt(v[t-5]),!0):!f[0]||(kt(f[0]),!0):"down"===e&&t+5<v.length&&(kt(v[t+5]),!0)},p.appendChild(n),v.push(n)})(m[_],_);m.length||p.appendChild(a("div","catalog-filter-empty","El catálogo aún no informa géneros.")),ut=t,(n("app")||document.body).appendChild(t),window.DialogManager?window.DialogManager.open("catalogFilter",t,{returnFocus:pt,initialFocus:v[0],fallbackFocus:function(){if("section"===ee.screen){var e=n("screen-section");if(e)return e.querySelector(".section-sidebar-btn")||e}return null},onClose:function(){var e=ut||t;if(ut=null,e&&e.parentNode)try{e.parentNode.removeChild(e)}catch(e){}pt=null}}):v[0]&&kt(v[0])}}function sr(){xe||nr(),qt("search"),ee.searchQuery||dr(),kt(Ee)}function cr(e){var t=n("search-suggestions");if(t)if(r(t),!e||e.length<2)t.classList.remove("is-active");else{for(var i=c(e.trim()),o=[],l={},s=0;s<u.length;s++){var d=u[s];if(d&&d.title){var p=c(d.title),f=p.indexOf(i);if(-1!==f){var v=p.replace(/[^a-z0-9]/g,"");if(!l[v]){l[v]=!0;var h=(0===f?100:50)+10*(parseFloat(d.score)||0);o.push({title:d.title,score:h})}}}}o.sort(function(e,t){return t.score-e.score});var g=o.slice(0,5);if(0!==g.length){t.classList.add("is-active");var m=a("span","search-sug-label","Sugerencias:");t.appendChild(m);for(var y=0;y<g.length;y++)(function(e){var n=a("button","search-sug-chip focusable",e);n._activate=function(){pr(e)},Ht(n),t.appendChild(n)})(g[y].title)}else t.classList.remove("is-active")}}function dr(){if(Le&&!ee.searchQuery){r(Le);for(var e=function(){for(var e=[],t={},a=0;a<u.length;a++){var n=u[a];if(n&&n.title&&!t[n.id]){t[n.id]=!0;var r=0,i=(String(n.category||"")+" "+String(n.kind||"")).toLowerCase();/top|clasificad|popular|ranking|destacad/i.test(i)&&(r+=140),/estreno|teatral|cartelera|novedad/i.test(i)&&(r+=120),(/2026/.test(i)||"2026"===String(n.year))&&(r+=90),(/2025/.test(i)||"2025"===String(n.year))&&(r+=60),/netflix|hbo|disney|prime|apple|paramount/i.test(i)&&(r+=40),r+=15*(parseFloat(n.score)||0);var o=parseInt(n.year,10)||0;o>2e3&&(r+=2*(o-2e3)),e.push({item:n,score:r})}}e.sort(function(e,t){return t.score-e.score});for(var l=[],s={},c=0;c<e.length&&l.length<10;c++){var d=e[c].item.title.toLowerCase().replace(/[^a-z0-9]/g,"");s[d]||(s[d]=!0,l.push(e[c].item))}return l.length?l:u.slice(0,10)}(),t=0;t<e.length;t++)Le.appendChild(rr(e[t],t));ta()}}function ur(){Ee&&("INPUT"===Ee.tagName?Ee.value!==(ee.searchQuery||"")&&(Ee.value=ee.searchQuery||""):ee.searchQuery?(Ee.textContent=ee.searchQuery,Ee.classList.remove("is-placeholder")):(Ee.textContent="Buscar películas, series…",Ee.classList.add("is-placeholder")))}function pr(e){ee.searchQuery=e,ur(),vr()}function fr(){try{Ee&&Ee.blur&&Ee.blur()}catch(e){}try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}ee.searchTimer&&(clearTimeout(ee.searchTimer),ee.searchTimer=null),ee.searchQuery="",ur(),cr(""),Te&&r(Te),ee.searchMatches=[],ee.searchPage=0,De&&(De.textContent=""),ke&&ke.classList.remove("is-active"),_e&&_e.classList.remove("is-active"),Me&&Me.classList.remove("is-hidden")}function vr(){var e=ee.searchQuery||"",t=c(e.trim());if(t){cr(e.trim());for(var a=[],n={},r=0;r<u.length;r++){var i=u[r];if(i&&i.id&&!n[i.id]){var o=c(i.title||""),l=i.alias?c(i.alias):"",s=0;if(o===t)s+=2e3;else if(0===o.indexOf(t))s+=1e3;else{-1!==o.indexOf(" "+t)?s+=500:-1!==o.indexOf(t)?s+=250:l&&-1!==l.indexOf(t)&&(s+=150)}if(s>0){n[i.id]=!0,s+=15*(parseFloat(i.score)||0);var d=parseInt(i.year,10)||0;d>2e3&&(s+=2*(d-2e3));var p=(String(i.category||"")+" "+String(i.kind||"")).toLowerCase();/top|destacad|estreno|popular|cartelera/i.test(p)&&(s+=100),/netflix|hbo|disney|prime|apple|paramount/i.test(p)&&(s+=50),a.push({item:i,score:s})}}}a.sort(function(e,t){return t.score-e.score});for(var f=[],h=0;h<a.length;h++)f.push(a[h].item);if(gr(f),ee.searchTimer&&clearTimeout(ee.searchTimer),"portal"===v.mode&&t.length>=2){var g=++ee.searchSeq;ee.searchTimer=setTimeout(function(){U("search",{value:e.trim()},function(e,t){if(g===ee.searchSeq&&!e&&t&&!1!==t.returnValue&&t.items&&t.items.length){for(var a=f.slice(),n={},r=0;r<a.length;r++)n[String(a[r].id)]=!0;for(var i=0;i<t.items.length;i++){var o=L(t.items[i],a.length+1);n[String(o.id)]||(n[String(o.id)]=!0,a.push(o))}gr(a)}})},350)}}else cr(""),fr()}window.toggleSeasonPopup=function(e,t){if(Ot&&Ot.isOpen("seasonPopup"))Ot.close("seasonPopup");else if(tr)ar();else if(t&&t.seasons&&!(t.seasons.length<2)){var n=e?e.querySelector(".season-arrow"):null;n&&n.classList.add("is-open"),tr=a("div","season-popup");var r=Math.min(330,54*t.seasons.length);tr.style.position="absolute",tr.style.left="80px",tr.style.top="100px",tr.style.width="280px",tr.style.maxHeight="330px",tr.style.height=r+"px";for(var i="number"==typeof ee.detailSeason?ee.detailSeason:0,o=null,l=0;l<t.seasons.length;l++)(function(e){var n=t.seasons[e],r=e===i,l=a("div","season-popup-item focusable"+(r?" is-selected":"")),s="Temporada "+(n.number||e+1);l.appendChild(a("span","season-item-text",s));var c=a("img","season-item-check");c.src="assets/original/vod/icon_nation_selected.png",c.alt="",l.appendChild(c),(r||!o&&0===e)&&(o=l),l._activate=function(){ar(),ee.detailSeason!==e&&(ee.detailSeason=e,ee.detailRange=0,ee.detailEpisode=null,rs("Cargando temporada…"),U("detail",{contentId:n.id},function(e,a){if(!e&&a&&!1!==a.returnValue){var r=t.seasons&&t.seasons.length>1?t.seasons:t._catalogSeasons,i=t._catalogSeasons;a.item&&$(t,a.item),i&&(t._catalogSeasons=i),r&&r.length&&(t.seasons=r,t.kind="serie",t.type="teleplay"),t.episodes=a.episodes||[],t.seasonId=n.id,n._episodes=t.episodes,ee.detailEpisode=t.episodes[0]||null}Yn(t)}))},l._onMove=function(a){return"up"===a?!(e>0&&tr.children[e-1])||(kt(tr.children[e-1]),!0):"down"===a?!(e<t.seasons.length-1&&tr.children[e+1])||(kt(tr.children[e+1]),!0):"left"===a||"right"===a},tr.appendChild(l)})(l);Se?Se.appendChild(tr):document.body.appendChild(tr);var s=e||ee.focus;Ot.open("seasonPopup",tr,{returnFocus:s,initialFocus:o,onClose:function(){tr&&tr.parentNode&&tr.parentNode.removeChild(tr),tr=null;var e=Se?Se.querySelector(".season-arrow"):null;e&&e.classList.remove("is-open")}})}};var hr=10;function gr(e){ee.searchMatches=e||[],ee.searchPage=0,mr(0,-1)}function mr(e,t){var a=ee.searchMatches||[];if(Me.classList.add("is-hidden"),ke.classList.add("is-active"),r(Te),0===a.length)return _e.classList.add("is-active"),void(De&&(De.textContent=""));_e.classList.remove("is-active");var n=Math.ceil(a.length/hr),i=Math.max(0,Math.min(n-1,e||0));ee.searchPage=i;var l=i*hr,s=Math.min(a.length,l+hr);De&&(De.textContent="Resultados "+(l+1)+"-"+s+" de "+a.length+(n>1?"  ·  Página "+(i+1)+"/"+n:""));for(var c=l;c<s;c++){var d=c-l,u=rr(L(a[c],c+1),d),p=u.querySelector(".poster");p&&function(e,t){p._onMove=function(n){return"down"===n&&e>=5&&s<a.length?(mr(i+1,t),!0):"up"===n&&e<5&&l>0&&(mr(i-1,5+t),!0)}}(d,d%5),Te.appendChild(u)}if(Te.style.height="874px",t>=0){var f=Te.querySelectorAll(".poster.focusable")[t];f||(f=_t(Te)),f&&kt(f)}else if("search"===ee.screen&&(o(ee.focus,".search-hot")||o(ee.focus,".search-results"))){var v=_t(Te);v&&kt(v)}}function yr(){ee.searchNumeric=!ee.searchNumeric;var e=xe.querySelector(".kb-action.switch .ico");e&&(e.className="ico ico-switch",e.textContent=ee.searchNumeric?"ABC":"123");var t=xe.querySelectorAll(".kb-row:not(.kb-row-num)");if(ee.searchNumeric){for(var n=0;n<t.length;n++)t[n].classList.add("hidden");if(!xe.querySelector(".kb-row-num"))for(var r=[["1","2","3","4","5","6","7"],["8","9","0"," "]],i=0;i<r.length;i++){var o=a("div","kb-row kb-row-num");o.style.top=264+88.5*i+"px";for(var l=0;l<r[i].length;l++){var s=a("div","kb-key focusable"+(" "===r[i][l]?" space":"")," "===r[i][l]?"":r[i][l]);s._activate=function(e){return function(){pr(ee.searchQuery+e)}}(r[i][l]),o.appendChild(s)}xe.appendChild(o)}for(var c=xe.querySelectorAll(".kb-row-num"),d=0;d<c.length;d++)c[d].classList.remove("hidden")}else{for(var u=0;u<t.length;u++)t[u].classList.remove("hidden");at.forEach(function(e){e.classList.remove("hidden")});for(var p=xe.querySelectorAll(".kb-row-num"),f=0;f<p.length;f++)p[f].classList.add("hidden")}}function br(){Ie||function(){Ie=n("settings-menu"),Ae=n("settings-right"),r(Ie),r(Ae),rt=[];var _xpExitScr=n("screen-settings");if(_xpExitScr&&!_xpExitScr.querySelector(".settings-exit-btn")){var _xpExitBtn=a("button","settings-exit-btn focusable","⏻ Salir");_xpExitBtn._activate=function(){document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:!0}))};_xpExitScr.appendChild(_xpExitBtn)}for(var t=null,o=0;o<Y.length;o++){var l=Y[o];if(l.group&&l.group!==t){var s=a("div","settings-group",t=l.group);Ie.appendChild(s)}var c=a("div","settings-item focusable"),d=a("div","settings-icon");d.innerHTML=Z[l.id]||"",c.appendChild(d);var u=a("div","settings-text");u.appendChild(a("div","settings-label",l.label)),l.desc&&u.appendChild(a("div","settings-desc",l.desc)),c.appendChild(u),c._index=o,c._activate=function(e){return function(){Cr(e,!0)}}(o),c._onMove=function(e){if("right"===e){var t=_t(Ae.querySelector(".settings-panel.is-active"));return t&&kt(t),!0}return!1},Ie.appendChild(c),rt.push(c)}for(var p in(nt={}).profile=xr(),nt.history=Mr(),nt.addons=kr(),nt.share=function(){var e=a("div","settings-panel share-panel");e.appendChild(a("div","share-head","Compartir XuperTV")),e.appendChild(a("div","share-sub","Instala XuperTV en cualquier otro televisor LG webOS de tu hogar o de tus amigos directamente desde el instalador IPK."));var t=a("div","share-free");t.appendChild(a("div","share-free-badge","100% GRATIS")),t.appendChild(a("div","share-free-text","Esta aplicación es y siempre será gratuita y sin fines de lucro. No compres suscripciones ni pagues a intermediarios.")),e.appendChild(t);var n=a("div","share-warning");n.appendChild(a("div","share-warning-title","Protege a tu comunidad contra revendedores")),n.appendChild(a("div","share-warning-text","Si alguien intentó cobrarte por esta app, repórtalo en nuestra comunidad. El código y las descargas son abiertas.")),e.appendChild(n);var r=a("div","share-qr-box"),i=a("img","share-qr");i.src="assets/original/settings/qr_telegram.png",i.alt="Telegram QR",r.appendChild(i);var o=a("div","share-qr-text");return o.appendChild(a("div","share-qr-title","Canal oficial de novedades y soporte")),o.appendChild(a("div","share-qr-line","Únete a nuestro canal para descargar las versiones más recientes, reportar incidencias y conocer nuevas funciones.")),o.appendChild(a("div","share-qr-handle","@CristiancoDEV")),o.appendChild(a("div","share-qr-url","https://github.com/cristianco7/XUPER-HYDRA-PORT-WEBOS")),r.appendChild(o),e.appendChild(r),e}(),nt.playback=function(){var e=wr("Configuración global de reproducción");e.classList.add("pb-panel");e.appendChild(a("div","sp-global-note","Estas preferencias se aplican automáticamente a todas las películas y series nuevas.")),e.appendChild(i(a("div","sp-hr"),0,206,1478,1)),Sr(e,230,"Reproductor",["Normal (directo)","Modo fluido"],"streamMode","smooth"===ee.playback.streamMode?1:0),Sr(e,326,"Calidad preferida",["Automática (hasta 4K)","1080p (Recomendada)","720p (Ahorro)"],"quality","1080"===ee.playback.quality?1:"720"===ee.playback.quality?2:0),Sr(e,422,"Formato de pantalla",["Pantalla completa","Normal","16:9","4:3"],"screen",ee.playback.screen),Sr(e,518,"Audio preferido",["Español","Portugués","Inglés"],"audio",ee.playback.audio),e.appendChild(i(a("div","sp-hr"),0,610,1478,1)),e.appendChild(a("div","sp-subtitle-h","Subtítulos"));var t=a("div","sp-switch focusable "+(ee.playback.subtitle?"on":"off"));return t._activate=function(){ee.playback.subtitle=!ee.playback.subtitle,t.className="sp-switch focusable "+(ee.playback.subtitle?"on":"off"),oe(),kt(t)},e.appendChild(t),Sr(e,690,"Idioma",["Español","Portugués","Inglés"],"subLang",ee.playback.subLang),Sr(e,786,"Tamaño",["Normal","Grande","Pequeño"],"size",ee.playback.size),function(e){var t=a("div","pb-row");t.style.top="880px",t.appendChild(a("div","pb-label","Estilo"));var n=["white","yellow","cyan"].indexOf(ee.playback.style);n<0&&(n=0);for(var r=["#ffffff","#f6e33f","#ffffff"],i=0;i<3;i++){var o=a("div","pb-opt focusable"+(i===n?" is-checked":""));o.style.marginLeft=(0===i?0:28)+"px",o.appendChild(a("div","radio"));var l=a("span",null,"Aa");l.style.color=r[i],2===i&&(l.style.background="#000000",l.style.display="inline-block",l.style.width="94px",l.style.height="50px",l.style.lineHeight="50px",l.style.fontSize="28px"),o.appendChild(l),o._group="style",o._index=i,o._activate=function(){ee.playback.style=["white","yellow","cyan"][this._index]||"white",Vi(),oe();for(var t=e.querySelectorAll(".pb-opt"),a=0;a<t.length;a++)"style"===t[a]._group&&t[a].classList.toggle("is-checked",t[a]._index===this._index)},t.appendChild(o)}e.appendChild(t)}(e),e}(),nt.netdiag=function(){var t=wr("Diagnóstico de red");t.appendChild(a("div","dg-note","Comprueba si tu operador de internet está bloqueando los servidores de XuperTV. La app ya usa un DNS seguro (DNS-over-HTTPS) para evitarlo; esta prueba solo lo muestra.")),t.appendChild(i(a("div","sp-hr"),0,206,1478,1));var n=a("div","dg-btn focusable","Analizar red");i(n,52,220,280,54);var o=a("div","dg-btn dg-report-btn focusable","Generar reporte");i(o,346,220,320,54);var l=a("div","dg-btn dg-report-btn focusable","Ver TV en vivo");i(l,680,220,300,54);var s=a("div","dg-btn dg-report-btn focusable","Nueva Identidad");i(s,994,220,300,54);var c=a("div","dg-summary",'Pulsa "Analizar red" para empezar.');i(c,52,294,1380,50);var d=a("div","dg-head");i(d,52,362,1380,38),d.appendChild(a("span","dg-host","Dominio")),d.appendChild(a("span","dg-local","DNS del televisor")),d.appendChild(a("span","dg-state","Estado")),d.appendChild(a("span","dg-ip","Dirección real (DNS seguro)"));var u=a("div","dg-list");i(u,52,410,1380,378);var p=a("div","dg-env","");i(p,52,800,1380,28),Lr=p;var f=a("div","dg-foot",'Si el estado dice "Bloqueado", tu operador está interceptando el nombre del servidor, pero la app ya conecta por la dirección real. El reproductor Normal y el Modo Fluido usan este mismo DNS seguro. Si el vídeo sigue sin abrir con la conexión en verde, el bloqueo es por dirección: hace falta un túnel (VPN local).');return i(f,52,838,1380,120),n._activate=function(){Or(n,c,u)},l._activate=function(){U("liveLog",{events:[]},function(t,n){var r=n&&n.events||[],i=n&&n.proxyStats,o=[];o.push("REPRODUCCION TV EN VIVO"),o.push("Version: "+e),o.push("Ahora: "+(ee.playerMode||"sin reproduccion")+" | modo "+(ee.streamMode||"normal")+(ee.streamError?" | error "+Ir(ee.streamError):"")),o.push(""),t?o.push("Servicio: "+Ir(t)):r.length||o.push("Sin eventos todavia. Abre un canal de TV, espera un rato y vuelve aqui.");for(var s=Math.max(0,r.length-16);s<r.length;s++){var d=r[s]||{};o.push(Ir(d.ev||"?")+"  t="+(d.t||0)+"s  rs="+(d.rs||0)+"  err="+(d.err||0)+"  buf="+(d.buf||0)+(d.b0?"-"+d.b0:"")+(d.ns?"  ns="+d.ns:"")+(d.ch?"  "+Ir(d.ch):""))}if(o.push(""),i&&o.push("PROXY CDN: peticiones "+(i.reqs||0)+" | errores "+(i.errors||0)+" | timeouts "+(i.timeouts||0)+" | HTTP>=400 "+(i.badStatus||0)+(i.lastError?" | ultimo: "+Ir(i.lastError):"")),i&&i.hls&&i.hls.length){for(var p=[],f=Math.max(0,i.hls.length-4);f<i.hls.length;f++){var v=i.hls[f]||{};p.push("segs="+(v.segs||0)+"/"+(v.out||v.segs||0)+(v.l247?" 247":"")+" tipo="+(v.type||"?")+(v.end?" FIN":"")+" tgt="+(v.tgt||0)+" ms="+(v.ms||"?")+"/"+(v.oms||v.ms||"?")+(v.st?" start="+v.st:""))}o.push("HLS: "+p.join(" | "))}if(i&&i.seg&&i.seg.length){for(var h=[],g=Math.max(0,i.seg.length-4);g<i.seg.length;g++){var m=i.seg[g]||{};h.push("hace "+Math.max(0,Math.round((Date.now()-(m.at||0))/1e3))+"s c="+(m.code||0)+" "+Math.round((m.len||0)/1024)+"KB "+(m.ms||0)+"ms"+(m.err?" "+Ir(m.err):""))}o.push("SEG: "+h.join(" | "))}o.push("Foto de esta pantalla = lo que necesito para ver el corte.");for(var y=a("div","dg-report",o.join("\n"));u.firstChild;)u.removeChild(u.firstChild);u.appendChild(y),c.className="dg-summary ok",c.textContent="Log listo. Toma una foto de esta pantalla.",kt(l)},8e3)},s._activate=function(){c.className="dg-summary",c.textContent="Restableciendo identidad y renovando sesión...",U("setSession",{action:"reset"},function(e,t){e?(c.className="dg-summary err",c.textContent="Error al restablecer identidad: "+Ir(e&&e.message||e),Qa("Error al restablecer identidad")):(ma=!1,c.className="dg-summary ok",c.textContent="Identidad restablecida con éxito. Nueva sesión activa.",Qa("Nueva identidad asignada")),kt(s)},15e3)},o._activate=function(){!function(e,t){if(!_r.report){_r.runId++,_r.running=!1;var n=window.__xuperViewport||{};_r.report={version:(document.querySelector(".welcome-version")||{}).textContent||"desconocida",verdict:"sin respuesta",partial:!0,pending:!0,screen:{w:n.w||0,h:n.h||0,scale:n.scale||0,panelW:n.panelW||0,panelH:n.panelH||0},layers:{},hosts:[]}}r(t);var i=a("div","dg-report",function(e){var t=[],a=e.screen||{},n=e.layers||{},r=e.hosts||[];t.push("REPORTE DE SOPORTE XUPERTV"),t.push("Versión: "+(e.version||"desconocida")),t.push("Pantalla: "+(a.w&&a.h?a.w+"×"+a.h:"sin datos")+(a.panelW&&a.panelH?" | panel "+a.panelW+"×"+a.panelH:"")+(a.scale?" | escala "+a.scale:"")),t.push("Red: "+(e.verdict||"sin resultado")+(e.partial?" (parcial)":"")),e.pending&&t.push("Diagnóstico: sin respuesta / detenido para generar este reporte"),e.serviceError&&t.push("Servicio: "+Ir(e.serviceError)),t.push("Portal: "+Ar(n.portal)),t.push("Sesión: "+Ar(n.session)),t.push("TV en vivo: "+Ar(n.live)),t.push("Películas/series: "+Ar(n.vod)),t.push("Reproductor: "+(ee.playerMode||"sin reproducción")+" | modo "+(ee.streamMode||"normal")+(ee.streamError?" | error "+Ir(ee.streamError):""));var i=e&&e.devMode||ee.devMode;i&&t.push("Modo Dev LG: "+(i.enabled?i.registered?"Renovación automática activa 24/7 (lg.pirate.vodka)":i.message||"Activo":"No detectado en esta TV"));var o=window.__xuperTiming||{};"number"==typeof o.resolveMs&&o.resolveMs>=0&&t.push("Tiempos: resolver "+Math.round(o.resolveMs)+" ms | primer cuadro "+("number"==typeof o.firstFrameMs&&o.firstFrameMs>=0?Math.round(o.firstFrameMs/100)/10+" s":"pendiente"));for(var l=0;l<r.length&&l<5;l++)t.push("Host "+(l+1)+": "+Ir(r[l].host)+" — "+Tr(r[l]));var s=e.liveLog||[];if(s.length){t.push(""),t.push("TV EN VIVO (ultimos eventos):");for(var c=0;c<s.length&&c<14;c++){var d=s[c]||{};t.push("  "+Ir(d.ev||"?")+" t="+(d.t||0)+"s rs="+(d.rs||0)+" err="+(d.err||0)+" buf="+(d.buf||0)+(d.b0?"-"+d.b0:"")+(d.ns?" ns="+d.ns:"")+(d.ch?" "+Ir(d.ch):""))}}var u=e.proxyStats;u&&t.push("","PROXY CDN: peticiones "+(u.reqs||0)+" | errores "+(u.errors||0)+" | timeouts "+(u.timeouts||0)+" | HTTP>=400 "+(u.badStatus||0)+(u.lastError?" | ultimo: "+Ir(u.lastError):""));var p=e.proxyStats&&e.proxyStats.hls;if(p&&p.length){for(var f=[],v=Math.max(0,p.length-4);v<p.length;v++){var h=p[v]||{};f.push("segs="+(h.segs||0)+"/"+(h.out||h.segs||0)+(h.l247?" 247":"")+" tipo="+(h.type||"?")+(h.end?" FIN":"")+" tgt="+(h.tgt||0)+" ms="+(h.ms||"?")+"/"+(h.oms||h.ms||"?")+(h.st?" start="+h.st:""))}t.push("HLS: "+f.join(" | "))}var g=e.proxyStats&&e.proxyStats.seg;if(g&&g.length){for(var m=[],y=Math.max(0,g.length-4);y<g.length;y++){var b=g[y]||{};m.push("hace "+Math.max(0,Math.round((Date.now()-(b.at||0))/1e3))+"s c="+(b.code||0)+" "+Math.round((b.len||0)/1024)+"KB "+(b.ms||0)+"ms"+(b.err?" "+Ir(b.err):""))}t.push("SEG: "+m.join(" | "))}var C=e.relay;if(C){t.push("","MODO FLUIDO: "+Ir(C.state||"?")+(C.error?" ("+Ir(C.error)+")":"")+(C.running?" | relay activo":" | relay detenido"));for(var w=C.log||[],S=0;S<w.length;S++)t.push("  "+Ir(w[S]))}return t.push(""),t.push("Privacidad: este reporte no incluye enlaces, tokens, cabeceras ni historial."),t.push("Toma una foto de esta pantalla y envíala al soporte."),t.join("\n")}(_r.report));t.appendChild(i),e.className="dg-summary ok",e.textContent="Reporte listo. Toma una foto de esta pantalla y envíala al soporte."}(c,u)},t._ensureDiag=function(){_r.report?Dr(c,u,_r.report):Or(n,c,u)},t.appendChild(n),t.appendChild(o),t.appendChild(l),t.appendChild(s),t.appendChild(c),t.appendChild(d),t.appendChild(u),t.appendChild(p),t.appendChild(f),t}(),nt.parent=function(){
  var e=a("div","settings-panel");
  var KEY="xuper_parental_v1";
  function loadState(){
    try{
      var v=JSON.parse(localStorage.getItem(KEY)||"null");
      if(v&&typeof v==="object")return {enabled:!!v.enabled,salt:String(v.salt||""),hash:String(v.hash||"")};
    }catch(_){}
    return {enabled:!1,salt:"",hash:""};
  }
  function saveState(x){try{localStorage.setItem(KEY,JSON.stringify(x))}catch(_){}}
  function utf8(str){try{return unescape(encodeURIComponent(String(str)))}catch(_){return String(str)}}
  function sha256(input){
    function rr(v,n){return(v>>>n)|(v<<(32-n))}
    var maxWord=Math.pow(2,32),result="",words=[],asciiBitLength=input.length*8;
    var hash=sha256.h=sha256.h||[],k=sha256.k=sha256.k||[],primeCounter=k.length,isComposite={};
    for(var candidate=2;primeCounter<64;candidate++){
      if(!isComposite[candidate]){
        for(var q=0;q<313;q+=candidate)isComposite[q]=candidate;
        hash[primeCounter]=(Math.pow(candidate,0.5)*maxWord)|0;
        k[primeCounter++]=(Math.pow(candidate,1/3)*maxWord)|0;
      }
    }
    input+="\x80";
    while(input.length%64-56)input+="\x00";
    for(q=0;q<input.length;q++){
      var code=input.charCodeAt(q);
      if(code>>8)return "";
      words[q>>2]|=code<<(((3-q)%4)*8);
    }
    words[words.length]=((asciiBitLength/maxWord)|0);
    words[words.length]=(asciiBitLength);
    for(var j=0;j<words.length;){
      var w=words.slice(j,j+=16),oldHash=hash;
      hash=hash.slice(0,8);
      for(q=0;q<64;q++){
        var w15=w[q-15],w2=w[q-2],aa=hash[0],ee2=hash[4];
        var temp1=(hash[7]+(rr(ee2,6)^rr(ee2,11)^rr(ee2,25))+((ee2&hash[5])^((~ee2)&hash[6]))+k[q]+(w[q]=(q<16)?w[q]:(w[q-16]+(rr(w15,7)^rr(w15,18)^(w15>>>3))+w[q-7]+(rr(w2,17)^rr(w2,19)^(w2>>>10)))))|0;
        var temp2=(rr(aa,2)^rr(aa,13)^rr(aa,22))+((aa&hash[1])^(aa&hash[2])^(hash[1]&hash[2]));
        hash=[(temp1+temp2)|0].concat(hash);
        hash[4]=(hash[4]+temp1)|0;
      }
      for(q=0;q<8;q++)hash[q]=(hash[q]+oldHash[q])|0;
    }
    for(q=0;q<8;q++){
      for(var b=3;b+1;b--){
        var byte=(hash[q]>>(b*8))&255;
        result+=((byte<16)?0:"")+byte.toString(16);
      }
    }
    return result;
  }
  function randomSalt(){
    var out="",idx;
    try{
      var buf=new Uint8Array(16);
      crypto.getRandomValues(buf);
      for(idx=0;idx<buf.length;idx++)out+=("0"+buf[idx].toString(16)).slice(-2);
    }catch(_){
      for(idx=0;idx<16;idx++)out+=("0"+Math.floor(Math.random()*256).toString(16)).slice(-2);
    }
    return out;
  }
  function hashPin(pin,salt){return sha256(salt+"|"+utf8(pin)+"|xuper-parental")}
  var st=loadState();
  if(st.enabled){
    ee.adultEnabled=!1;
    ne.adultEnabled=!1;
    try{ie(te,ne)}catch(_){}
  }
  e.appendChild(a("div","pl-title","Control parental"));
  e.appendChild(a("div","pl-tip","Bloquea el contenido para adultos (+18). Para activarlo, crea primero una contraseña de 4 dígitos."));
  var estado=a("div","pl-label","");
  estado.style.top="214px";
  e.appendChild(estado);
  var pinLabel=a("div","pl-label","");
  pinLabel.style.top="276px";
  pinLabel.style.fontSize="18px";
  e.appendChild(pinLabel);
  var boxes=a("div","pl-boxes focusable");
  boxes.tabIndex=0;
  boxes.style.top="330px";
  var boxEls=[];
  for(var bi=0;bi<4;bi++){
    var bx=a("div","pl-box","");
    boxes.appendChild(bx);
    boxEls.push(bx);
  }
  e.appendChild(boxes);
  var keypad=a("div","pl-keypad");
  e.appendChild(keypad);
  var padKeys=[];
  function addPadKey(label,fn,cls){
    var k=a("div","pl-key focusable"+(cls?" "+cls:""),label);
    k._activate=fn;
    keypad.appendChild(k);
    padKeys.push(k);
    return k;
  }
  function addDigit(d){ if(pin.length<4){pin+=d;updateBoxes();} }
  for(var dk=1;dk<=9;dk++)(function(d){addPadKey(String(d),function(){addDigit(String(d));});})(dk);
  addPadKey("0",function(){addDigit("0");});
  addPadKey("⌫",function(){pin=pin.slice(0,-1);updateBoxes();},"pl-key-del");
  padKeys.forEach(function(k,idx){
    k._onMove=function(dir){
      if(dir==="right"&&idx<padKeys.length-1){kt(padKeys[idx+1]);return!0}
      if(dir==="left"&&idx>0){kt(padKeys[idx-1]);return!0}
      if(dir==="up"){kt(boxes);return!0}
      if(dir==="down"){kt(primary);return!0}
      return!1
    };
  });
  var note=a("div","pl-note","");
  note.style.top="402px";
  note.style.color="#c4c4c4";
  e.appendChild(note);
  var primary=a("div","pl-ok focusable","Crear contraseña");
  primary.style.left="80px";
  primary.style.top="500px";
  primary.style.width="340px";
  e.appendChild(primary);
  var secondary=a("div","pl-ok focusable","Cambiar contraseña");
  secondary.style.left="450px";
  secondary.style.top="500px";
  secondary.style.width="340px";
  secondary.style.display="none";
  e.appendChild(secondary);
  var adultLabel=a("div","pl-label","Contenido +18");
  adultLabel.style.top="600px";
  e.appendChild(adultLabel);
  var sw=a("div","sp-switch focusable");
  sw.style.top="596px";
  sw.style.left="340px";
  e.appendChild(sw);
  var adultNote=a("div","pl-note","");
  adultNote.style.top="656px";
  adultNote.style.color="#c4c4c4";
  e.appendChild(adultNote);

  var mode=st.hash?(st.enabled?"deactivate":"activate"):"create";
  var stage=0,tempPin="",pin="",pendingAdult=false;
  function setNote(text,ok){
    note.textContent=text||"";
    note.style.color=ok?"#38d27a":"#c91923";
  }
  function updateBoxes(){
    for(var x=0;x<4;x++){
      boxEls[x].textContent=pin[x]||"";
      boxEls[x].classList.toggle("is-filled",!!pin[x]);
    }
  }
  function render(){
    st=loadState();
    estado.textContent="Control parental: "+(st.enabled?"Activado":"Desactivado");
    estado.style.color=st.enabled?"#38d27a":"#ffffff";
    var pinLabels={
      create:stage===1?"Repite la contraseña":"Contraseña (4 dígitos)",
      activate:"Contraseña",
      deactivate:"Contraseña",
      change:stage===1?"Contraseña actual":stage===2?"Nueva contraseña":"Repite la nueva contraseña"
    };
    pinLabel.textContent=pendingAdult&&st.hash?"Contraseña para activar +18":(pinLabels[mode]||"Contraseña");
    var primLabels={
      create:stage===1?"Confirmar":"Crear contraseña",
      activate:"Activar",
      deactivate:"Desactivar",
      change:stage===3?"Guardar":"Continuar"
    };
    primary.textContent=pendingAdult&&st.hash?"Aceptar":(primLabels[mode]||"Aceptar");
    secondary.style.display=st.hash?"":"none";
    sw.className="sp-switch focusable "+(ee.adultEnabled?"on":"off");
    adultNote.textContent=st.enabled
      ?(ee.adultEnabled?"+18 visible por ahora: se volverá a bloquear al reiniciar.":"Bloqueado por control parental: escribe la contraseña para mostrar +18.")
      :(ee.adultEnabled?"Activo: se mostrarán categorías y canales +18.":"Desactivado: se ocultarán categorías y canales +18.");
    updateBoxes();
  }
  function submit(){
    st=loadState();
    if(pin.length<4){setNote("La contraseña debe tener 4 dígitos.");return}
    if(pendingAdult&&st.hash){
      if(hashPin(pin,st.salt)!==st.hash){pin="";setNote("Contraseña incorrecta.");updateBoxes();return}
      pendingAdult=!1;
      pin="";
      ee.adultEnabled=!0;
      ne.adultEnabled=!0;
      try{ie(te,ne)}catch(_){}
      try{$a(Aa)}catch(_){}
      try{Ll(ee.channel)}catch(_){}
      try{xpSyncAdultTab()}catch(_){}
      setNote("Contenido +18 activado.",true);
      Qa("Contenido +18 habilitado");
      render();
      return;
    }
    if(mode==="create"){
      if(stage===0){
        tempPin=pin;
        stage=1;
        pin="";
        setNote("Repite la contraseña para confirmar.",true);
        render();
        return;
      }
      if(pin!==tempPin){
        tempPin="";
        stage=0;
        pin="";
        setNote("Las contraseñas no coinciden. Inténtalo de nuevo.");
        render();
        return;
      }
      st.salt=randomSalt();
      st.hash=hashPin(pin,st.salt);
      st.enabled=!1;
      saveState(st);
      stage=0;
      pin="";
      if(pendingAdult){
        pendingAdult=!1;
        ee.adultEnabled=!0;
        ne.adultEnabled=!0;
        try{ie(te,ne)}catch(_){}
        try{$a(Aa)}catch(_){}
        try{Ll(ee.channel)}catch(_){}
        try{xpSyncAdultTab()}catch(_){}
        mode="activate";
        setNote("Contenido +18 activado.",true);
        Qa("Contenido +18 habilitado");
        render();
        return;
      }
      mode="activate";
      setNote("Contraseña creada. Ahora puedes activar el control parental.",true);
      render();
      return;
    }
    if(mode==="activate"){
      if(hashPin(pin,st.salt)!==st.hash){pin="";setNote("Contraseña incorrecta.");updateBoxes();return}
      st.enabled=!0;
      saveState(st);
      ee.adultEnabled=!1;
      ne.adultEnabled=!1;
      try{ie(te,ne)}catch(_){}
      try{$a(Aa)}catch(_){}
      try{Ll(ee.channel)}catch(_){}
      try{xpSyncAdultTab()}catch(_){}
      mode="deactivate";
      pin="";
      setNote("Control parental activado: contenido +18 bloqueado.",true);
      Qa("Control parental activado");
      render();
      return;
    }
    if(mode==="deactivate"){
      if(hashPin(pin,st.salt)!==st.hash){pin="";setNote("Contraseña incorrecta.");updateBoxes();return}
      st.enabled=!1;
      saveState(st);
      mode="activate";
      pin="";
      setNote("Control parental desactivado.",true);
      Qa("Control parental desactivado");
      render();
      return;
    }
    if(mode==="change"){
      if(stage===1){
        if(hashPin(pin,st.salt)!==st.hash){pin="";setNote("Contraseña incorrecta.");updateBoxes();return}
        stage=2;
        pin="";
        setNote("Escribe la nueva contraseña.",true);
        render();
        return;
      }
      if(stage===2){
        tempPin=pin;
        stage=3;
        pin="";
        setNote("Repite la nueva contraseña.",true);
        render();
        return;
      }
      if(pin!==tempPin){
        tempPin="";
        stage=1;
        pin="";
        setNote("No coinciden. Escribe la contraseña actual.");
        render();
        return;
      }
      st.salt=randomSalt();
      st.hash=hashPin(pin,st.salt);
      saveState(st);
      mode=st.enabled?"deactivate":"activate";
      stage=0;
      pin="";
      setNote("Contraseña actualizada.",true);
      render();
    }
  }
  function pinKeydown(ev){
    var key=ev.key||"";
    if(/^[0-9]$/.test(key)){
      if(pin.length<4)pin+=key;
      updateBoxes();
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if(key==="Backspace"){
      pin=pin.slice(0,-1);
      updateBoxes();
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if(key==="Enter"){
      ev.preventDefault();
      ev.stopPropagation();
      submit();
    }
  }
  boxes.addEventListener("keydown",pinKeydown);
  keypad.addEventListener("keydown",pinKeydown);
  boxes._activate=function(){try{boxes.focus()}catch(_){}};

  boxes._onMove=function(dir){
    if(dir==="down"){kt(padKeys[0]);return!0}
    if(dir==="right"){kt(primary);return!0}
    return!1
  };
  primary._activate=submit;

  primary._onMove=function(dir){
    if(dir==="left"){kt(boxes);return!0}
    if(dir==="right"&&secondary.style.display!=="none"){kt(secondary);return!0}
    if(dir==="up"){kt(padKeys[0]);return!0}
    if(dir==="down"){kt(sw);return!0}
    return!1
  };
  secondary._activate=function(){
    if(!st.hash)return;
    mode="change";
    stage=1;
    pin="";
    setNote("Escribe tu contraseña actual.",true);
    render();
  };

  secondary._onMove=function(dir){
    if(dir==="left"){kt(primary);return!0}
    if(dir==="down"){kt(sw);return!0}
    return!1
  };
  sw._activate=function(){
    if(!ee.adultEnabled){
      if(!st.hash){
        pendingAdult=!0;
        mode="create";
        stage=0;
        pin="";
        setNote("Crea una contraseña de 4 dígitos para activar +18.",true);
        render();
        try{boxes.focus()}catch(_){}
        return;
      }
      pendingAdult=!0;
      pin="";
      setNote("Escribe tu contraseña para activar el contenido +18.",true);
      render();
      try{boxes.focus()}catch(_){}
      return;
    }
    ee.adultEnabled=!1;
    ne.adultEnabled=!1;
    try{ie(te,ne)}catch(_){}
    try{$a(Aa)}catch(_){}
    try{Ll(ee.channel)}catch(_){}
    try{xpSyncAdultTab()}catch(_){}
    setNote("Contenido +18 oculto.",true);
    Qa("Contenido +18 oculto");
    render();
  };
  sw._onMove=function(dir){
    if(dir==="up"){kt(secondary.style.display!=="none"?secondary:primary);return!0}
    return!1
  };

  setNote(st.hash?(st.enabled?"Escribe la contraseña para desactivar.":"Escribe la contraseña para activar."):"Escribe una contraseña nueva.",true);
  render();
  return e;
}(),
nt.display=function(){var e=wr("Pantalla y compatibilidad"),t=a("div","sp-global-note","La compatibilidad 720p se aplica al instalar esta versión. Este ajuste no reduce ni modifica la superficie de vídeo."),n=a("div","pb-row"),r=[{id:"auto",label:"Automático"},{id:"hd",label:"Compatibilidad HD"}];e.appendChild(t),n.style.top="210px";var i=a("div","pb-label","Tamaño de interfaz");i.style.width="400px",i.style.minWidth="400px",i.style.whiteSpace="nowrap",n.appendChild(i);for(var o=0;o<r.length;o++)(function(e){var t=a("div","pb-opt focusable"+(ne.uiScaleMode===e.id?" is-checked":""));t.style.marginLeft=0===e.index?0:"28px",t.appendChild(a("div","radio")),t.appendChild(a("span",null,e.label)),t._activate=function(){ne.uiScaleMode=e.id,ie(te,ne),Xs(),Qa("hd"===e.id?"Compatibilidad HD activada":"Tamaño automático restaurado");for(var a=n.querySelectorAll(".pb-opt"),r=0;r<a.length;r++)a[r].classList.toggle("is-checked",a[r]===t);kt(t)},n.appendChild(t)})({id:r[o].id,label:r[o].label,index:o});return e.appendChild(n),e}(),nt.maintenance=function(){
  var e=wr("Mantenimiento");
  e.appendChild(a("div","mt-note","Limpia archivos temporales, libera la caché o deja la aplicación como recién instalada. Restablecer y reiniciar piden una segunda pulsación para confirmar."));
  e.appendChild(i(a("div","sp-hr"),0,176,1478,1));
  var status=a("div","mt-status","Selecciona una tarea de mantenimiento.");
  i(status,52,500,1408,74);
  e.appendChild(status);
  var help=a("div","mt-help");
  i(help,52,600,1408,238);
  e.appendChild(help);
  var tips=[
    ["Temporales","Archivos de trabajo y restos de sesiones anteriores. No afecta a tu cuenta ni a tus ajustes."],
    ["Caché","Imágenes, scripts y datos descargados. La app los vuelve a descargar cuando los necesita."],
    ["Restablecer","Borra ajustes, historial, favoritos, addons y caché. Conserva la sesión del portal y los canales."],
    ["Reiniciar","Cierra y vuelve a abrir la aplicación sin borrar ningún dato."]
  ];
  for(var j=0;j<tips.length;j++){
    var row=a("div","mt-help-row");
    row.appendChild(a("span","mt-help-k",tips[j][0]));
    row.appendChild(a("span","mt-help-t",tips[j][1]));
    help.appendChild(row);
  }
  var cards={};
  var pending=null,pendingTimer=null,busy=false;
  function fmt(bytes){
    var v=Number(bytes)||0;
    if(v>=1073741824)return (v/1073741824).toFixed(2)+" GB";
    if(v>=1048576)return (v/1048576).toFixed(1)+" MB";
    if(v>=1024)return Math.round(v/1024)+" KB";
    return v+" B";
  }
  function setStatus(text,kind){
    status.className="mt-status"+(kind?" "+kind:"");
    status.textContent=text;
  }
  function cancelPending(){
    pending=null;
    if(pendingTimer){clearTimeout(pendingTimer);pendingTimer=null;}
    for(var k in cards)if(cards.hasOwnProperty(k))cards[k].el.classList.remove("is-confirming");
  }
  function refreshInfo(){
    var api=window.xuperDesktopInfo&&window.xuperDesktopInfo.getMaintenanceInfo;
    if(!api||!cards.temp)return;
    api().then(function(r){
      if(!r||r.ok===false){
        cards.temp.badge.textContent="Sin datos";
        cards.cache.badge.textContent="Sin datos";
        return;
      }
      cards.temp.badge.textContent=fmt(r.tempBytes);
      cards.cache.badge.textContent=fmt(r.cacheBytes);
    }).catch(function(){
      if(cards.temp)cards.temp.badge.textContent="Sin datos";
      if(cards.cache)cards.cache.badge.textContent="Sin datos";
    });
  }
  function run(card,action,title){
    if(busy)return;
    var destructive=action==="reset"||action==="restart";
    if(destructive&&pending!==action){
      cancelPending();
      pending=action;
      card.classList.add("is-confirming");
      setStatus("Pulsa otra vez para confirmar: "+title+". Se cancela en 8 segundos.","warn");
      pendingTimer=setTimeout(function(){
        if(pending===action){
          cancelPending();
          setStatus("Confirmación cancelada. No se cambió nada.","");
          kt(card);
        }
      },8000);
      return;
    }
    cancelPending();
    var api=window.xuperDesktopInfo&&window.xuperDesktopInfo.runMaintenance;
    if(!api){
      setStatus("Mantenimiento no disponible en esta versión.","bad");
      return;
    }
    busy=true;
    card.classList.add("is-busy");
    setStatus(title+"…","");
    api({action:action}).then(function(r){
      busy=false;
      card.classList.remove("is-busy");
      if(!r||r.ok===false){
        setStatus("No se pudo completar: "+((r&&r.message)||"error desconocido")+".","bad");
        refreshInfo();
        kt(card);
        return;
      }
      if(action==="temp"){
        setStatus("Temporales eliminados: "+Number(r.files||0)+" archivo(s) · "+fmt(r.bytes||0)+" liberados.","ok");
        refreshInfo();
      }else if(action==="cache"){
        setStatus("Caché limpiada: "+fmt(r.bytes||0)+" liberados.","ok");
        refreshInfo();
      }else if(action==="reset"){
        setStatus("Sistema restablecido. La aplicación se reiniciará ahora.","ok");
      }else if(action==="restart"){
        setStatus("Reiniciando la aplicación…","ok");
      }
      kt(card);
    }).catch(function(err){
      busy=false;
      card.classList.remove("is-busy");
      setStatus("No se pudo completar: "+Ir(err&&err.message||err)+".","bad");
      refreshInfo();
      kt(card);
    });
  }
  function makeCard(action,title,desc,icon,left,top){
    var card=a("div","mt-card focusable");
    i(card,left,top,686,124);
    var ic=a("div","mt-icon");
    ic.innerHTML=icon;
    card.appendChild(ic);
    var tx=a("div","mt-text");
    tx.appendChild(a("div","mt-title",title));
    tx.appendChild(a("div","mt-desc",desc));
    card.appendChild(tx);
    var badge=a("div","mt-badge","Calculando…");
    card.appendChild(badge);
    card._activate=function(){run(card,action,title);};
    e.appendChild(card);
    cards[action]={el:card,badge:badge,title:title};
  }
  makeCard("temp","Limpiar temporales","Borra archivos de trabajo de la app","<svg viewBox=\"0 0 32 32\"><path d=\"M6 10h20M12 10V6h8v4M9 10l1.5 17h11L23 10\"/><path d=\"M14 15v7M18 15v7\"/></svg>",52,210);
  makeCard("cache","Limpiar caché","Libera imágenes, scripts y datos descargados","<svg viewBox=\"0 0 32 32\"><ellipse cx=\"16\" cy=\"8\" rx=\"9\" ry=\"4\"/><path d=\"M7 8v16c0 2.2 4 4 9 4s9-1.8 9-4V8\"/><path d=\"M7 16c0 2.2 4 4 9 4s9-1.8 9-4\"/></svg>",770,210);
  makeCard("reset","Restablecer sistema","Devuelve la app a su estado inicial","<svg viewBox=\"0 0 32 32\"><path d=\"M26 16a10 10 0 1 1-3-7.1\"/><path d=\"M26 5v8h-8\"/></svg>",52,354);
  makeCard("restart","Reiniciar","Cierra y vuelve a abrir la aplicación","<svg viewBox=\"0 0 32 32\"><path d=\"M16 4v12\"/><path d=\"M9 8.5a11 11 0 1 0 14 0\"/></svg>",770,354);
  cards.reset.badge.textContent="Ajustes";
  cards.restart.badge.textContent="App";
  e._cancelPending=function(){if(pending||pendingTimer)cancelPending();};
  e._refresh=refreshInfo;
  refreshInfo();
  return e;
}(),nt.controls=function(){
  var e=wr("Controles y conexiones");
  e.appendChild(a("div","mt-note","Configura controles y conexiones. Los emparejamientos los gestiona Windows o el televisor: aquí abres el panel correcto y compruebas si los botones de tu control llegan a la app."));
  e.appendChild(i(a("div","sp-hr"),0,208,1478,1));
  var status=a("div","mt-status","Elige una opción para configurar o probar un control.");
  i(status,52,650,1408,96);
  e.appendChild(status);
  var help=a("div","mt-help");
  i(help,52,770,1408,240);
  e.appendChild(help);
  var tips=[
    ["Bluetooth","Windows administra el emparejamiento de mandos, teclados y audífonos Bluetooth."],
    ["Wi-Fi","La red se configura en Windows; aquí abrimos el panel exacto."],
    ["Prueba","Con un control conectado, enfoca el detector y pulsa botones: verás qué tecla llega."]
  ];
  for(var j=0;j<tips.length;j++){
    var row=a("div","mt-help-row");
    row.appendChild(a("span","mt-help-k",tips[j][0]));
    row.appendChild(a("span","mt-help-t",tips[j][1]));
    help.appendChild(row);
  }
  function setStatus(text,kind){
    status.className="mt-status"+(kind?" "+kind:"");
    status.textContent=text;
  }
  function openSettings(target,label){
    var api=window.xuperDesktopInfo&&window.xuperDesktopInfo.openSystemSettings;
    if(!api){
      setStatus("No se pueden abrir los ajustes de Windows en esta versión. Abre Configuración de Windows → "+label+" manualmente.","bad");
      return;
    }
    setStatus("Abriendo "+label+" de Windows…","");
    api(target).then(function(r){
      if(r&&r.ok)setStatus("Se abrió "+label+" en Windows. Empareja el dispositivo allí y vuelve a la app.","ok");
      else setStatus("No se pudo abrir "+label+": "+((r&&r.message)||"error desconocido")+".","bad");
    }).catch(function(err){
      setStatus("No se pudo abrir "+label+": "+(err&&err.message||err)+".","bad");
    });
  }
  var cards={};
  function makeCard(action,title,desc,icon,left,top,badgeText){
    var card=a("div","mt-card focusable");
    i(card,left,top,686,104);
    var ic=a("div","mt-icon");
    ic.innerHTML=icon;
    card.appendChild(ic);
    var tx=a("div","mt-text");
    tx.appendChild(a("div","mt-title",title));
    tx.appendChild(a("div","mt-desc",desc));
    card.appendChild(tx);
    var badge=a("div","mt-badge",badgeText||"Abrir");
    card.appendChild(badge);
    card._activate=function(){run(action,title);};
    e.appendChild(card);
    cards[action]={el:card,badge:badge,title:title};
    return card;
  }
  function run(action,title){
    if(action==="bluetooth")return openSettings("bluetooth","Bluetooth");
    if(action==="wifi")return openSettings("wifi","Wi-Fi");
    if(action==="universal")return setStatus("Control universal: conecta su receptor IR por USB. Windows lo verá como teclado HID; después usa «Probar control» para confirmar los botones. Si no responde, prueba otro puerto USB y revisa las pilas.","");
    if(action==="smartv")return setStatus("Controles de Smart TV: los mandos por HDMI-CEC no llegan a la PC. Opciones: usar la app en la TV, conectar un receptor IR USB o emparejar el mando Bluetooth del televisor con Windows.","");
    if(action==="onn")return setStatus("ONN TV: pon el mando en modo emparejamiento (mantén Inicio + Atrás), empareja desde Bluetooth de Windows y pruébalo en «Probar control».","");
  }
  makeCard("bluetooth","Control Bluetooth","Empareja mandos, teclados y audífonos","<svg viewBox=\"0 0 32 32\"><path d=\"M9 8l14 16M9 24L23 8\"/><path d=\"M16 4v24l7-5-14-8 14-8-7-5z\"/></svg>",52,224,"Ajustes");
  makeCard("wifi","Wi-Fi","Red inalámbrica del equipo","<svg viewBox=\"0 0 32 32\"><path d=\"M4 12c7-6 17-6 24 0\"/><path d=\"M8 17c5-4 11-4 16 0\"/><path d=\"M12 22c3-2 5-2 8 0\"/><circle cx=\"16\" cy=\"27\" r=\"2\"/></svg>",770,224,"Ajustes");
  makeCard("universal","Control universal","Receptor IR USB y botones","<svg viewBox=\"0 0 32 32\"><rect x=\"7\" y=\"12\" width=\"18\" height=\"16\" rx=\"4\"/><circle cx=\"13\" cy=\"18\" r=\"1.6\"/><circle cx=\"19\" cy=\"18\" r=\"1.6\"/><path d=\"M13 8c0-3 6-3 6-6\"/></svg>",52,348,"Guía");
  makeCard("smartv","Controles de Smart TV","Mandos de televisor y HDMI-CEC","<svg viewBox=\"0 0 32 32\"><rect x=\"4\" y=\"6\" width=\"24\" height=\"16\" rx=\"2\"/><path d=\"M12 26h8M16 22v4\"/></svg>",770,348,"Guía");
  makeCard("onn","ONN TV","Mando ONN / Android TV","<svg viewBox=\"0 0 32 32\"><rect x=\"8\" y=\"4\" width=\"16\" height=\"24\" rx=\"4\"/><circle cx=\"16\" cy=\"10\" r=\"2.2\"/><path d=\"M12 16h8M12 21h8\"/></svg>",52,472,"Guía");
  var probe=makeCard("probe","Probar control","Detecta los botones que llegan a la app","<svg viewBox=\"0 0 32 32\"><path d=\"M16 4v10\"/><circle cx=\"16\" cy=\"19\" r=\"9\"/><path d=\"M16 14v5l4 3\"/></svg>",770,472,"Detector");
  probe.tabIndex=0;
  probe._activate=function(){
    try{probe.focus()}catch(_){}
    setStatus("Detector activo: pulsa cualquier botón del control (Esc para volver).","");
  };
  probe.addEventListener("keydown",function(ev){
    if(ev.key==="Escape")return;
    ev.preventDefault();ev.stopPropagation();
    var code=ev.keyCode||ev.which||0;
    setStatus("Botón detectado: "+ev.key+(code?" (código "+code+")":"")+".","ok");
    cards.probe.badge.textContent=String(ev.key||"—").slice(0,12);
  });
  return e;
}(),nt.updates=function(){
  var e=wr("Agregar y actualizaciones");
  e.appendChild(a("div","sp-global-note","Administra tus addons, busca listas M3U / M3U8 de IPTV actualizadas en GitHub y comprueba si hay una nueva versión de la app."));
  var status=a("div","upd-status","Elige una opción para empezar.");
  i(status,52,170,1408,56);
  e.appendChild(status);
  function setStatus(text,kind){
    status.className="upd-status"+(kind?" "+kind:"");
    status.textContent=text||"";
  }
  var appBtn=a("div","upd-btn focusable","Buscar actualización");
  i(appBtn,52,280,420,56);
  e.appendChild(appBtn);
  var catBtn=a("div","upd-btn focusable","Buscar listas M3U / IPTV");
  i(catBtn,492,280,420,56);
  e.appendChild(catBtn);
  var adminBtn=a("div","upd-btn focusable","Administrar Addons");
  i(adminBtn,932,280,420,56);
  adminBtn._activate=function(){try{ln()}catch(_){}};
  e.appendChild(adminBtn);
  var cap1=a("div","upd-cap","Actualizaciones y listas");
  i(cap1,52,248,1408,20);
  e.appendChild(cap1);
  var urlInput=document.createElement("input");
  urlInput.type="url";
  urlInput.className="upd-input focusable";
  urlInput.placeholder="https://…/lista.m3u8";
  urlInput.spellcheck=!1;
  i(urlInput,52,390,780,52);
  e.appendChild(urlInput);
  var urlBtn=a("div","upd-btn focusable","Añadir a Addons");
  i(urlBtn,852,388,330,54);
  e.appendChild(urlBtn);
  var guideBtn=a("div","upd-btn focusable","Guía y glosario");
  i(guideBtn,1202,388,258,54);
  guideBtn._activate=function(){try{xpOpenListsGuide()}catch(_){}};
  e.appendChild(guideBtn);
  var cap2=a("div","upd-cap","Añadir por URL");
  i(cap2,52,358,600,20);
  e.appendChild(cap2);
  function mkInput(ph,left,top,width){
    var el=document.createElement("input");
    el.type="text";
    el.className="upd-input focusable";
    el.placeholder=ph;
    el.spellcheck=!1;
    i(el,left,top,width,56);
    e.appendChild(el);
    return el;
  }
  var xtServer=mkInput("Servidor IPTV (http://host)",52,494,330);
  var xtPort=mkInput("Puerto",402,494,90);
  var xtUser=mkInput("Usuario",512,494,210);
  var xtPass=mkInput("Contraseña",742,494,210);
  var xtCountry=mkInput("País (opcional)",972,494,160);
  var xtBtn=a("div","upd-btn focusable","Probar y añadir IPTV");
  i(xtBtn,1152,494,308,54);
  e.appendChild(xtBtn);
  var cap3=a("div","upd-cap","Cuenta IPTV (Xtream)");
  i(cap3,52,462,600,20);
  e.appendChild(cap3);
  xtBtn._activate=function(){
    var server=String(xtServer.value||"").trim();
    var port=String(xtPort.value||"").trim();
    var user=String(xtUser.value||"").trim();
    var pass=String(xtPass.value||"");
    var country=String(xtCountry.value||"").trim();
    if(!server||!user||!pass){setStatus("Escribe servidor, usuario y contraseña.","warn");return}
    setStatus("Probando la cuenta IPTV…","");
    U("xtreamChannels",{server:server,port:port,user:user,pass:pass,country:country},function(err,res){
      if(err||!res||!res.channels||!res.channels.length){setStatus("No se pudo cargar la cuenta IPTV: "+(err||"sin canales"),"bad");return}
      var entry={id:"xt_"+Date.now().toString(36),name:"IPTV · "+user+(country?" ("+country+")":""),url:"",xtream:{server:(res.account&&res.account.server)||server,port:port,user:user,pass:pass,country:country}};
      var current=ua()||[];
      current.push(entry);
      pa(current);
      setStatus("Lista IPTV añadida: "+user+" ("+res.channels.length+" canales). Ábrela en En Vivo → Addons M3U.","ok");
      Qa("Lista IPTV añadida");
    });
  };
  [xtServer,xtPort,xtUser,xtPass,xtCountry].forEach(function(el){
    el.addEventListener("keydown",function(ev){
      if(ev.key==="Enter"){ev.preventDefault();ev.stopPropagation();xtBtn._activate()}
    });
  });
  var filterInput=document.createElement("input");
  filterInput.type="search";
  filterInput.className="upd-input focusable";
  filterInput.placeholder="Filtrar país o fuente…";
  i(filterInput,52,574,470,48);
  e.appendChild(filterInput);
  var count=a("div","upd-count","");
  i(count,532,574,540,48);
  e.appendChild(count);
  var reviewBtn=a("div","upd-btn focusable","Revisar listas");
  i(reviewBtn,1092,574,368,48);
  reviewBtn._activate=function(){try{xpOpenListCheck()}catch(_){}};
  e.appendChild(reviewBtn);
  var list=a("div","upd-list scrollable");
  i(list,52,644,1408,236);
  e.appendChild(list);
  var hint=a("div","upd-hint","HLS = vídeo/audio por HTTP Live Streaming (.m3u8). Las listas se instalan en Addons M3U; algunas señales pueden estar caídas según el país del emisor.");
  i(hint,52,900,1408,40);
  e.appendChild(hint);

  var rows=[],catalog=[];
  function install(name,url){
    if(!/^https?:\/\//i.test(String(url||""))){setStatus("URL no válida: debe empezar por http:// o https://","bad");return}
    var current=ua()||[];
    for(var x=0;x<current.length;x++){
      if(current[x]&&String(current[x].url||"").toLowerCase()===String(url).toLowerCase()){setStatus("Esa lista ya está en Addons M3U: "+name,"warn");return}
    }
    var id="m3u_"+Date.now().toString(36)+Math.floor(Math.random()*1e4).toString(36);
    current.push({id:id,name:name,url:url});
    pa(current);
    setStatus("Lista instalada: "+name+". Ábrela en En Vivo → Addons M3U.","ok");
    Qa("Lista añadida a Addons M3U");
  }
  function renderRows(){
    while(list.firstChild)list.removeChild(list.firstChild);
    rows=[];
    var q=String(filterInput.value||"").toLowerCase(),shown=0;
    for(var x=0;x<catalog.length;x++){
      var it=catalog[x];
      if(q&&(String(it.name)+" "+String(it.source)+" "+String(it.kind)).toLowerCase().indexOf(q)<0)continue;
      var row=a("div","upd-row focusable");
      row.appendChild(a("div","upd-row-name",it.name));
      row.appendChild(a("div","upd-row-src",it.source));
      row.appendChild(a("div","upd-badge",it.kind));
      row.appendChild(a("div","upd-row-size",it.size?Math.max(1,Math.round(it.size/1024))+" KB":""));
      row._item=it;
      row._activate=function(item){return function(){install(item.name+" · "+item.source,item.url)}}(it);
      list.appendChild(row);
      rows.push(row);
      shown++;
    }
    count.textContent=catalog.length?shown+" de "+catalog.length+" listas":"Sin listas todavía";
  }
  filterInput.addEventListener("input",renderRows);

  appBtn._activate=function(){
    setStatus("Buscando actualización de la app…","");
    try{
      on(true,function(err,info){
        if(err){setStatus("No se pudo comprobar: "+err,"bad");return}
        if(!info){setStatus("Sin respuesta del actualizador.","bad");return}
        if(info.updateAvailable)setStatus("Nueva versión disponible: v"+(info.latestVersion||"")+" (actual v"+(info.currentVersion||"")+").","ok");
        else setStatus("Tienes la última versión (v"+(info.currentVersion||info.latestVersion||window.APP_VERSION||"")+")."+(info.changelog?" "+info.changelog:""),"ok");
      });
    }catch(err){setStatus("No se pudo comprobar: "+err,"bad")}
  };
  catBtn._activate=function(){
    setStatus("Buscando listas actualizadas en GitHub…","");
    U("m3uCatalog",{},function(err,res){
      if(err||!res||!res.sources||!res.sources.length){setStatus("No se pudieron obtener listas: "+(err||"sin datos"),"bad");return}
      catalog=res.sources;
      renderRows();
      setStatus("Listas encontradas: "+catalog.length+". Selecciona una para instalarla en Addons M3U.","ok");
    });
  };
  urlBtn._activate=function(){
    var value=String(urlInput.value||"").trim();
    if(!value){setStatus("Escribe una URL M3U / M3U8 primero.","warn");return}
    install("Mi lista M3U",value);
  };
  urlInput.addEventListener("keydown",function(ev){
    if(ev.key==="Enter"){ev.preventDefault();ev.stopPropagation();urlBtn._activate()}
  });
  filterInput.addEventListener("keydown",function(ev){
    if(ev.key==="Enter"){ev.preventDefault();ev.stopPropagation();rows[0]&&kt(rows[0])}
  });
  renderRows();
  return e;
}(),
nt.feedback=function(){function t(t,n,r){var i=a("div","fb-sec");i.appendChild(a("div","fb-h2",t));for(var o=0;o<n.length;o++){var l=a("div","fb-item"),s=n[o][0],c=n[o][1];s&&l.appendChild(a("span","fb-k",s)),l.appendChild(a("span","fb-txt",c)),i.appendChild(l)}r.appendChild(i)}var e=a("div","settings-panel");e.appendChild(a("div","fb-title","Ayuda y funcionamiento")),e.appendChild(a("div","fb-hr"));var n=a("div","fb-guide"),r=a("div","fb-cols"),i=a("div","fb-col"),o=a("div","fb-col");return n.appendChild(r),r.appendChild(i),r.appendChild(o),t("Moverse por la app",[["Flechas o mouse","mueven la selección entre botones, carruseles y listas."],["OK / Enter / clic","abre o activa el elemento seleccionado."],["BACK / Esc","vuelve atrás o cierra el menú abierto."],["Rueda del mouse","desplaza el contenido de la pantalla."]],i),
t("Menú lateral",[["TV","canales en vivo del portal, vista previa y lista de canales."],["PLUTO TV · PLEX TV","catálogos adicionales de canales."],["DESTACADOS","novedades, recomendados y continuar viendo."],["PELÍCULA · SERIES · KIDS","secciones del catálogo por tipo."],["ANIME · NOVELAS","anime y telenovelas."]],i),
t("Barra superior",[["Buscar","teclado para buscar por título, actor o director."],["Filtrar","filtra el catálogo por género."],["Historial","lo que estabas viendo, favoritos y Mi lista."],["Favoritos","muestra solo tus canales favoritos."],["Todos los canales","el catálogo completo de canales disponibles."],["Catálogo IPTV","todas tus listas M3U, M3U8 e IPTV unificadas."],["Opciones","ajustes, seguridad, pantalla, diagnóstico y ayuda."]],i),
t("Listas y canales",[["Añadir M3U por URL","Opciones → Agregar y actualizaciones: pega el enlace y pulsa Añadir a Addons."],["Cuenta IPTV","escribe servidor, puerto, usuario y contraseña (Xtream) y prueba la conexión."],["Revisar listas","comprueba que cada lista instalada responda antes de usarla."],["Comprobar señal","en el Catálogo IPTV revisa los canales y oculta los que no responden."],["Guía y glosario","explica M3U, M3U8, HLS, EPG, Xtream y otros términos."],["Favoritos","la estrella de cada canal se guarda entre sesiones."]],i),
t("Películas y series",[["Categorías","elige una fila o carrusel; las flechas recorren los títulos."],["Ver más","al final del carrusel abre la lista completa de la categoría."],["Portada","OK abre la ficha con sinopsis, reparto, duración y calidad."],["Reproducir","inicia desde el principio o donde lo dejaste."],["Idioma / Favorito","elige audio y guarda el título en Mi lista."],["Temporadas","en series baja a temporadas y capítulos; OK reproduce."],["Avisos","en series avisa cuando hay capítulos nuevos."]],o),
t("En el reproductor",[["OK / Espacio","pausa o reanuda el vídeo."],["← / →","retrocede o avanza 10 segundos."],["Abajo","activa la barra de tiempo; usa las flechas y OK para confirmar."],["Arriba","abre capítulos, audio, subtítulos y pantalla."],["S / A","subtítulos (CC) e idioma de audio en vivo."],["P1 / P2 y códec","reproductor directo o compatible (H.264) y elección de códec."],["Normal / Modo Fluido","Modo Fluido corrige tirones; tarda algo más en iniciar."],["En vivo","← → cambian de canal; OK muestra la información."],["BACK / Esc","cierra el menú; otra vez sale al detalle."]],o),
t("Opciones y seguridad",[["Mi cuenta","estado de seguridad del sistema y filtro de enlaces."],["Antiphishing","avisa antes de abrir dominios sospechosos o IP directas."],["Antirastreo de IP","proxy opcional para ocultar tu IP en los streams."],["Control parental","contraseña de 4 dígitos para bloquear el contenido +18."],["Pantalla y compatibilidad","la interfaz se adapta sola a cualquier resolución."],["Diagnóstico","revisa DNS seguro, portal y reproducción en vivo."],["Mantenimiento","limpia caché y temporales, reinicia o restablece."],["Agregar y actualizaciones","listas M3U / IPTV, guía de listas y versión de la app."]],o),
n.appendChild(a("div","fb-note","Consejo: si un título se queda cargando, vuelve y elige otra fuente, o prueba Modo Fluido. Diagnóstico revisa la red y el streaming.")),e.appendChild(n),e}(),nt.about=function(){function t(t,n,r){var i=a("div","about-sec");i.appendChild(a("div","about-h2",t));for(var o=0;o<n.length;o++)i.appendChild(a("div","about-item",n[o]));r.appendChild(i)}var e=a("div","settings-panel");e.appendChild(a("div","sp-title plain","Requisitos")),e.appendChild(i(a("div","sp-hr soft"),0,165,1498,1)),e.appendChild(a("div","about-intro","XuPer Tv Gama Edition 2.0 · Creado por Javier Gamardo · 100% gratis · Port nativo para Windows, sin emuladores ni TV webOS. TV en vivo, cine, series, anime y novelas."));var n=a("div","about-wrap"),r=a("div","about-grid"),o=a("div","about-col"),l=a("div","about-col"),s=a("div","about-col");return n.appendChild(r),r.appendChild(o),r.appendChild(l),r.appendChild(s),t("Requisitos mínimos",["Windows 10 u 11 de 64 bits.","CPU dual-core de 2.0 GHz o superior.","4 GB de RAM.","GPU compatible con DirectX 11 y H.264.","2 GB libres en disco para la app y la caché.","Pantalla de 1280×720 o superior.","Internet de 10 Mbps para HD.","Puertos locales 8915 y 8795 libres."],o),t("Componentes y herramientas",["Electron + Chromium: incluido en la aplicación.","Servicio local Node.js en el puerto 8915: incluido.","FFmpeg para el relay del puerto 8795: incluido.","HLS.js 1.7.4 y mpegts.js 1.8.2: incluidos.","Media Foundation y D3D11 del sistema: decodificación por hardware.","Controlador de vídeo NVIDIA, AMD o Intel actualizado.","Visual C++ Redistributable 2015-2022: recomendado.","Acceso a Internet al portal y a los servidores de contenido."],l),t("Recomendaciones",["8 GB de RAM, disco SSD y 5 GB libres para caché.","CPU de 4 núcleos (i5/i7 o Ryzen 5) para 1080p fluido.","Conexión por cable Ethernet o Wi-Fi de 5 GHz.","Para HEVC y 1080p se recomienda GPU dedicada; la GT 730 funciona.","Actualiza el controlador de vídeo desde el fabricante.","Cierra otros reproductores o navegadores si hay tirones.","Usa Modo Fluido en películas que se entrecorten.","No ejecutes la v1 y la v2 a la vez: comparten puertos.","1080p es lo recomendable; 4K puede no ser viable en esta GPU.","Permite la app y localhost en firewall o antivirus."],s),n.appendChild(a("div","about-footer","Probado en Windows 11 · Intel Core i7-6700 · 8 GB de RAM · NVIDIA GT 730 · 1920×1080 al 110 %. XuPer Tv Gama Edition 2.0 (base 3.1.97). Port webOS original: CristiancoDEV.")),e.appendChild(n),e}(),nt)nt.hasOwnProperty(p)&&Ae.appendChild(nt[p])}(),qt("settings"),Cr(0,!1),kt(rt[0])}function Cr(e,t){if("string"==typeof e)for(var a=0;a<Y.length;a++)if(Y[a].id===e){e=a;break}e=Number(e)||0;var r=Y[e]&&Y[e].id||"profile",i=n("screen-settings");if(i&&i.classList.toggle("is-history-view","history"===r),"profile"===r&&nt.profile&&Ae){var o=xr();Ae.replaceChild(o,nt.profile),nt.profile=o}else if("history"===r&&nt.history&&Ae){var l=Mr();Ae.replaceChild(l,nt.history),nt.history=l}else if("addons"===r&&nt.addons&&Ae){var s=kr();Ae.replaceChild(s,nt.addons),nt.addons=s}else"netdiag"===r&&nt.netdiag&&nt.netdiag._ensureDiag&&nt.netdiag._ensureDiag();"maintenance"===r&&nt.maintenance&&nt.maintenance._refresh&&nt.maintenance._refresh(),"maintenance"!==r&&nt.maintenance&&nt.maintenance._cancelPending&&nt.maintenance._cancelPending();for(var c=0;c<rt.length;c++)rt[c].classList.toggle("is-selected",c===e);for(var d in nt)nt.hasOwnProperty(d)&&nt[d].classList.toggle("is-active",d===r);t&&kt(_t(nt[r])||rt[e])}function wr(e){var t=a("div","settings-panel");return t.appendChild(a("div","sp-title",e)),t}function Sr(e,t,n,r,i,o){var l=a("div","pb-row");l.style.top=t+"px",l.appendChild(a("div","pb-label",n));for(var s=0;s<r.length;s++){var c=a("div","pb-opt focusable"+(s===o?" is-checked":""));c.style.marginLeft=(0===s?0:28)+"px",c.appendChild(a("div","radio")),c.appendChild(a("span",null,r[s])),c._group=i,c._index=s,c._activate=function(){"streamMode"===this._group?(ee.playback.streamMode=1===this._index?"smooth":"normal",io={},oo(),ee.playerItem&&po(ee.playerItem)):"quality"===this._group?ee.playback.quality=1===this._index?"1080":2===this._index?"720":"auto":ee.playback[this._group]=this._index,Vi(),oe();for(var t=e.querySelectorAll(".pb-opt"),a=0;a<t.length;a++)t[a]._group===this._group&&t[a].classList.toggle("is-checked",t[a]._index===this._index)},l.appendChild(c)}e.appendChild(l)}function xr(){var e=a("div","settings-panel account-panel"),t=a("div","account-header-row"),n=a("div","account-avatar");n.innerHTML=Z.profile,t.appendChild(n);var r=a("div","account-profile-info");r.appendChild(a("div","account-number","XuPer Tv Gama Edition 2.0"));var i=a("div","account-badges-row");i.appendChild(a("span","account-badge badge-free","100% GRATIS")),i.appendChild(a("span","account-badge badge-device","GAMA EDITION 2.0")),r.appendChild(i),t.appendChild(r),e.appendChild(t);var o=a("div","account-metrics-grid"),l=a("div","account-metric-card");l.appendChild(a("div","am-label","PLAN Y SUSCRIPCIÓN")),l.appendChild(a("div","am-val","Acceso Ilimitado")),l.appendChild(a("div","am-sub","Sin pagos ni suscripciones")),o.appendChild(l);var s=a("div","account-metric-card");s.appendChild(a("div","am-label","MOTOR DE VIDEO")),s.appendChild(a("div","am-val","Modo Fluido fMP4")),s.appendChild(a("div","am-sub","HLS.js + FFmpeg")),o.appendChild(s);var c=a("div","account-metric-card");c.appendChild(a("div","am-label","SEGURIDAD Y RED")),c.appendChild(a("div","am-val","DoH Anycast Activo")),c.appendChild(a("div","am-sub","Camuflaje anti-bloqueo SNI")),o.appendChild(c),e.appendChild(o);e.appendChild(xpBuildSecuritySection());;return e}function Mr(){for(var e=a("div","settings-panel history-panel"),t=a("div","history-tabs"),n=[{id:"history",label:"Historia"},{id:"favs",label:"Mi favoritos"}],r=0;r<n.length;r++)(function(e){var n=a("div","history-tab focusable"+(it===e.id?" is-selected":""),e.label);n._activate=function(){it=e.id,Cr("history",!0)},t.appendChild(n)})(n[r]);e.appendChild(t),e.appendChild(a("div","history-rule"));var i=[];if("history"===it)i=ne.history||[];else if("favs"===it)for(var o=0;o<u.length;o++)ee.favs&&ee.favs[u[o].id]&&i.push({id:u[o].id,title:u[o].title,poster:u[o].poster||u[o].cover,series:_(u[o]),position:0});var l=a("div","history-total","Total ");l.appendChild(a("span",null,String(i.length))),e.appendChild(l);var s=a("div","history-grid");if(i.length)for(var c=0;c<i.length&&c<30;c++)(function(e){var t=a("div","history-card focusable"),n=document.createElement("img");n.className="history-poster",n.alt="",n.src=e.poster||"assets/original/common/bg_placehoder_vertical.png",t.appendChild(n);var r=e.series?"Ya miró hasta "+(e.episodeNumber?"epis. "+e.episodeNumber:"un episodio")+(e.position?" · "+Nr(e.position):""):"Ya miró hasta "+Nr(e.position||0);t.appendChild(a("div","history-progress",r)),t.appendChild(a("div","history-card-title",e.title||"Contenido")),t._activate=function(){$i(e)},s.appendChild(t)})(i[c]);else s.appendChild(a("div","history-grid-empty","No hay títulos para mostrar todavía."));return e.appendChild(s),e}function kr(){var e=a("div","settings-panel addons-panel");e.appendChild(a("div","sp-title","Addons y Listas M3U")),e.appendChild(a("div","sp-global-note","Extiende tu catálogo con miles de canales en vivo: Anime 24/7, Telenovelas, Cine continuo, Pluto TV y señales de TV abierta de Latinoamérica y España."));var t=a("div","account-card");t.appendChild(a("div","account-card-title","Canales en Vivo e IPTV Personalizado")),t.appendChild(a("div","account-card-text","Instala listas temáticas con un solo clic o añade tus propios enlaces M3U / M3U8 para disfrutar de televisión en vivo sin límites.")),e.appendChild(t);var n=a("button","account-action-btn focusable");n.innerHTML=Z.addons+"<span>Abrir Administrador de Addons</span>",n._activate=function(){ln()},n._onMove=function(e){if("left"===e){for(var t=2,a=0;a<Y.length;a++)if("addons"===Y[a].id){t=a;break}if(rt[t])return kt(rt[t]),!0}return!1},e.appendChild(n);var r=a("div","sp-global-note addons-tip",'Consejo: También puedes administrar tus listas directamente desde la sección En Vivo pulsando en la categoría "Addons M3U".');return e.appendChild(r),e}window.openSettingsCategory=Cr;var _r={running:!1,report:null,error:null,runId:0},Lr=null;function Tr(e){if(!e)return"Sin datos";switch(e.verdict){case"ok":return"Correcto";case"dns-distinto":return"Esquivado (DNS)";case"dns-local-falla":return"Esquivado (DoH)";case"sin-tcp":return"Sin conexión";case"tls-falla":return"HTTPS falla";case"sin-tiempo":return"Sin respuesta";default:return"Sin datos"}}function Er(e){return e?"ok"===e.verdict?"ok":"dns-distinto"===e.verdict||"dns-local-falla"===e.verdict||"sin-tiempo"===e.verdict||e.timeout?"warn":"bad":""}function Dr(e,t,n){r(t);var i=function(e){switch(e){case"ok":return{cls:"ok",text:"La conexión está bien: el catálogo y los servidores de vídeo responden."};case"dns-distinto":return{cls:"warn",text:"Tu operador devuelve direcciones distintas a las reales (bloqueo por DNS). La app ya las esquiva sola."};case"dns-local-falla":return{cls:"warn",text:"Tu operador bloquea el DNS del televisor (no devuelve estos dominios). La app ya lo esquiva con su DNS seguro."};case"doh-sin-respuesta":return{cls:"bad",text:"El DNS seguro no devolvió respuesta. Revisa la conexión del televisor."};case"doh-bloqueado":return{cls:"bad",text:"La red bloquea el DNS seguro (Cloudflare y Google por HTTPS)."};case"sin-salida":return{cls:"bad",text:"Los servidores no aceptan la conexión desde esta red."};case"algun-servidor":return{cls:"warn",text:"Un servidor de vídeo no respondió (suele rotar). El resto del catálogo sí responde: vuelve a analizar."};case"incompleto":return{cls:"warn",text:"La prueba no terminó: la TV no recibió respuesta de ningún servidor a tiempo. Vuelve a analizar; si se repite, apaga y enciende la TV."};case"servicio-sin-respuesta":return{cls:"bad",text:"El servicio de fondo no respondió. El reporte indica si fue el servicio completo o solo el diagnóstico."};default:return{cls:"",text:"Sin resultado todavía."}}}(n.verdict);e.textContent=i.text,e.className="dg-summary"+(i.cls?" "+i.cls:"");for(var o=n.hosts||[],l=0;l<o.length;l++){var s=o[l],c=a("div","dg-row "+Er(s)),d=s.doh&&s.doh.ok&&s.doh.ips.length?s.doh.ips:s.system.ips||[],u=s.system&&s.system.ok?s.system.ips.join(", "):"sin respuesta";c.appendChild(a("span","dg-host",s.host)),c.appendChild(a("span","dg-local",u)),c.appendChild(a("span","dg-state",Tr(s))),c.appendChild(a("span","dg-ip",d.join(", "))),t.appendChild(c)}for(var p=n.providers||[],f=[],v=[],h=0;h<p.length;h++)p[h].reachable?f.push(p[h].ip):v.push(p[h].ip);var g=p.length>0,m=a("div","dg-row dns");m.appendChild(a("span","dg-host","DNS seguro (DoH)")),m.appendChild(a("span","dg-local",g?f.length+"/"+p.length+" disponibles":"sin datos")),m.appendChild(a("span","dg-state",g?f.length?"Correcto":"Bloqueado":"No evaluado")),m.appendChild(a("span","dg-ip",f.join(", "))),g?f.length?m.className="dg-row dns ok":m.className="dg-row dns bad":m.className="dg-row dns warn",t.appendChild(m);var y=n.codec||{},b=!!(y.h264||y.hevc||y.hls),C=a("div","dg-row"+(b?" ok":" warn")),w=["H.264: "+(y.h264||"no informado"),"HEVC: "+(y.hevc||"no informado"),"HLS: "+(y.hls||"no informado")].join("  ");C.appendChild(a("span","dg-host","Códec")),C.appendChild(a("span","dg-local","")),C.appendChild(a("span","dg-state",b?"Informado":"No confirmado")),C.appendChild(a("span","dg-ip",w)),t.appendChild(C);for(var S=n.layers||{},x=[{key:"portal",label:"Portal"},{key:"session",label:"Sesión"},{key:"live",label:"Live CDN"},{key:"vod",label:"VOD CDN"}],M=!1,k=!1,_=0;_<x.length;_++){var L=x[_],T=S[L.key];if(T){"live"!==L.key||T.ok||T.timeout||(M=!0),"vod"!==L.key||T.ok||T.timeout||(k=!0);var E=a("div","dg-row "+(T.ok?"ok":T.timeout?"warn":"bad")),D=T.error||(T.status?"HTTP "+T.status:T.ok?"OK":"Error");"session"===L.key&&(D="userId "+(T.userId||"?")+"  token "+(T.token||"?"));var I=T.ms?" "+T.ms+" ms":"";E.appendChild(a("span","dg-host",L.label)),E.appendChild(a("span","dg-local","")),E.appendChild(a("span","dg-state",T.ok?"OK":T.timeout?"Sin respuesta":"Error")),E.appendChild(a("span","dg-ip",D+I)),t.appendChild(E)}}if("ok"===i.cls&&(M||k)&&(i={cls:"bad",text:"El DNS responde bien, pero "+(M&&k?"los canales en vivo y las películas":M?"los canales en vivo":"las películas")+" no se pueden abrir: tu operador bloquea las direcciones de vídeo (bloqueo por IP/SNI). Ese bloqueo no se arregla desde la app; hace falta una VPN en el router."},e.textContent=i.text,e.className="dg-summary "+i.cls),n.partial&&"bad"!==i.cls&&(e.textContent+=" (La prueba no terminó a tiempo: vuelve a analizar.)"),Lr){var A=n.screen||{},O=[];A.w&&A.h&&O.push("Pantalla "+A.w+"×"+A.h),A.panelW&&A.panelH&&O.push("panel "+A.panelW+"×"+A.panelH),A.scale&&O.push("escala "+Math.round(100*A.scale)/100),n.version&&O.push("versión "+n.version);var P=document.querySelector(".welcome-version"),q=P?String(P.textContent||"").replace(/[^\d.]/g,""):"";n.version&&q&&n.version!==q&&O.push("SERVICIO DESACTUALIZADO (app "+q+"): desenchufa la TV 30 s"),Lr.textContent=O.join(" · ")}}function Ir(e){var t=String(null==e?"":e);return(t=(t=(t=t.replace(/https?:\/\/[^\s"']+/gi,"[URL OCULTA]")).replace(/(token|signature|authorization|cookie|key)=?[^\s,&]*/gi,"$1=[OCULTO]")).replace(/[\r\n]+/g," ").replace(/\s+/g," ")).slice(0,150)}function Ar(e){return e?e.ok?e.status?"OK (HTTP "+e.status+")":"OK":e.timeout?"sin respuesta":"error"+(e.error?": "+Ir(e.error):""):"sin datos"}function Or(e,t,n){var i=_r.runId+1;function o(a){var r;_r.runId===i&&_r.running&&(_r.running=!1,_r.runId++,_r.report={version:(document.querySelector(".welcome-version")||{}).textContent||"desconocida",verdict:"servicio-sin-respuesta",partial:!0,serviceError:a,screen:(r=window.__xuperViewport||{},{w:r.w||0,h:r.h||0,scale:r.scale||0,panelW:r.panelW||0,panelH:r.panelH||0}),layers:{},hosts:[],providers:[]},e.textContent="Analizar de nuevo",Dr(t,n,_r.report))}_r.runId=i,_r.running=!0,_r.error=null,e.textContent="Analizando…",t.className="dg-summary",t.textContent="Consultando el DNS del televisor, el DNS seguro y los servidores…",r(n),n.appendChild(a("div","dg-row","Analizando…"));var l=!1,s=setTimeout(function(){l||(l=!0,o("ping no respondió en 25 segundos (el servicio no arrancó)"))},25e3);U("ping",{},function(e,t){!e&&t&&t.devMode&&(ee.devMode=t.devMode),l||(l=!0,clearTimeout(s),!e&&t||o("ping falló: "+Ir(e||"sin respuesta")))},24e3);var c=setTimeout(function(){_r.running&&_r.runId===i&&(t.textContent="Analizando… tu red está respondiendo lento, espera un momento.")},9e3),d=setTimeout(function(){_r.running&&_r.runId===i&&o("ping respondió, pero netdiag no devolvió resultado en 45 segundos")},45e3);U("netdiag",function(){var e=window.__xuperViewport||{},t=Fe||document.querySelector("video");function a(e){return t&&t.canPlayType(e)||""}return{screenW:e.w||0,screenH:e.h||0,screenScale:e.scale||0,panelW:e.panelW||0,panelH:e.panelH||0,codecH264:a('video/mp4; codecs="avc1.42E01E, mp4a.40.2"'),codecHEVC:a('video/mp4; codecs="hvc1.1.6.L93.B0"'),codecHLS:a("application/x-mpegURL"),liveUrl:H.live&&H.live.url||"",liveHeaders:H.live&&H.live.headers||{},vodUrl:H.vod&&H.vod.url||"",vodHeaders:H.vod&&H.vod.headers||{}}}(),function(a,r){if(_r.runId===i)if(clearTimeout(c),clearTimeout(d),_r.running=!1,e.textContent="Analizar de nuevo",e.parentNode&&-1!==e.parentNode.className.indexOf("is-active")&&kt(e),!a&&r)_r.report=r,Dr(t,n,r);else{_r.error=a||"sin respuesta",t.className="dg-summary bad";var o=String(a||"");/denied|permission|not permitted|bloqueado el servicio/i.test(o)?t.textContent=R:/exist|not found|no disponible/i.test(o)?t.textContent="El servicio de fondo no está instalado en la TV. Reinstala la app usando el instalador .bat":/timeout|tiempo|espera/i.test(o)?t.textContent="Tiempo de espera agotado. La conexión es muy lenta o el DNS de tu operador no responde.":t.textContent="No se pudo ejecutar la prueba ("+(o||"el servicio no respondió")+")."}},45e3)}var Pr=5e3,qr=null;function Nr(e){e=Math.max(0,Math.floor(e||0));var t=Math.floor(e/3600),a=Math.floor(e%3600/60),n=e%60;return s(t)+":"+s(a)+":"+s(n)}function Fr(e){if("number"==typeof e&&isFinite(e)&&e>0)return e;if("string"!=typeof e)return 0;var t=e.trim();if(!t||"—"===t||"-"===t)return 0;var a=t.match(/(\d+)\s*h(?:our|ora|s)?/i),n=t.match(/(\d+)\s*m(?:in|uto|s)?/i),r=t.match(/(\d+)\s*s(?:ec|eg)?/i);if(a||n||r)return 3600*(a?parseInt(a[1],10):0)+60*(n?parseInt(n[1],10):0)+(r?parseInt(r[1],10):0);if(-1!==t.indexOf(":")){var i=t.split(":");if(2===i.length){var o=Number(i[0]),l=Number(i[1]);if(isFinite(o)&&isFinite(l)&&o>=0&&l>=0)return 60*o+l}else if(3===i.length){o=Number(i[0]),l=Number(i[1]);var s=Number(i[2]);if(isFinite(o)&&isFinite(l)&&isFinite(s)&&o>=0&&l>=0&&s>=0)return 3600*o+60*l+s}}var c=Number(t);return isFinite(c)&&c>0?c:0}var Rr=null;function Br(){Rr&&(clearInterval(Rr),Rr=null)}function Hr(e,t){if(We&&Xe&&Ge){if(!gt&&Ue&&!Ue.classList.contains("is-visible")&&!Ue.classList.contains("dpb-mouse-visible"))return;gt&&(e=mt);var a=Fr(t);if(!a&&ee.playerEpisode&&ee.playerEpisode.duration&&(a=Fr(ee.playerEpisode.duration)),!a&&ee.playerItem&&ee.playerItem.duration&&(a=Fr(ee.playerItem.duration)),!a&&Fe&&isFinite(Fe.duration)&&Fe.duration>0&&(a=Fe.duration),!a&&Gi&&Gi.length){var n=Gi[Gi.length-1];n&&n.end>0&&(a=Math.round(n.end+60))}e=Number(e)||0,We.textContent=Nr(e),(!a||a<=0)&&e>(a=_(ee.playerItem)?2700:6300)&&(a=Math.round(1.15*e)),Xe.textContent=Nr(a);var r=Math.min(100,Math.max(0,e/a*100));if(Ge.style.width=r.toFixed(2)+"%",Ke&&(Ke.style.left=r.toFixed(2)+"%"),Fe&&Fe.buffered&&Fe.buffered.length>0)try{var i=Fe.buffered.end(Fe.buffered.length-1);Il&&(i+=Al);var o=Math.min(100,Math.max(0,i/a*100));Je&&(Je.style.width=o.toFixed(2)+"%")}catch(e){}}}function Vr(e){Qe||(Qe=n("player-osd-icon")),Qe&&(qr&&(clearTimeout(qr),qr=null),"pause"===e?(Qe.style.backgroundImage="url(assets/original/common/icon_status_pause.png)",Qe.classList.add("is-active")):"forward"===e?(Qe.style.backgroundImage="url(assets/original/common/icon_status_forward.png)",Qe.classList.add("is-active"),qr=setTimeout(function(){Qe.classList.remove("is-active")},900)):"backward"===e?(Qe.style.backgroundImage="url(assets/original/common/icon_status_backward.png)",Qe.classList.add("is-active"),qr=setTimeout(function(){Qe.classList.remove("is-active")},900)):Qe.classList.remove("is-active"))}function Ur(e){if(Fe){var t=Fe.duration;(isNaN(t)||t<=0)&&(t=86400);var a=Fe.currentTime||0,n=Math.max(0,Math.min(t,a+e));try{Fe.currentTime=n}catch(e){}"live"===ee.playerMode&&(Date.now()+8e3,Date.now()),Hr(n,Fe.duration),Wr(),Vr(e>0?"forward":"backward")}}function zr(){if(Fe)if(Fe.paused)Ss=!1,"live"===ee.playerMode&&(ws=!1),Ul(),Vr("none"),Wr();else{Ss=!0,"live"===ee.playerMode&&(ws=!0);try{Fe.pause()}catch(e){}Vr("pause"),Wr()}}function jr(){ee.infoTimer&&clearTimeout(ee.infoTimer);var _xpSp=document.getElementById("screen-player");if(_xpSp&&_xpSp.classList.contains("is-fullscreen"))return;ee.infoTimer=setTimeout(function(){ee.infoTimer=null,"player"!==ee.screen||ee.channelsOpen||Xr()},Pr)}function Wr(){ee.channelsOpen?Pe&&(Pe.classList.remove("is-active"),Pe.style.display="none"):(Us(),ee.infobar=!0,"vod"===ee.playerMode?(Ue&&Ue.classList.add("is-active"),Pe&&Pe.classList.remove("is-active")):(Pe&&Pe.classList.add("is-active"),Ue&&Ue.classList.remove("is-active")),jr())}function Xr(){ee.infoTimer&&(clearTimeout(ee.infoTimer),ee.infoTimer=null),ee.infobar=!1,Pe&&Pe.classList.remove("is-active"),Ue&&Ue.classList.remove("is-active")}function $r(){Wr()}function Gr(){Xr()}var Jr=null,Kr=null,Qr=null,Yr=null,Zr=null,ei=null,ti=null,ai=null,ni=null,ri=null,ii=null,oi=null,li=null,si=null,ci=null,di=null,ui=null,pi=null,fi=null,vi=null,hi=null,gi=null,mi=null,yi=null,bi=null,Ci=null,wi=null,Si=null,xi=null,Mi=null,ki=null,_i=!1,Li=!1,Ti=null,Ei=0,Di=!1,Ii=0,Ai=null,Oi=!1,Pi=!1,qi=0,Ni="normal",Fi="white",Ri="outline",Bi="contain",Hi=0;function Vi(){var e=ee.playback.style;"number"==typeof e&&(e=["white","yellow","cyan"][Number(e)||0]||"white"),Fi=["white","yellow","cyan","lime"].indexOf(e)>=0?e:"white";var t=ee.playback.subtitleBg;"number"==typeof t&&(t=["outline","none","box"][Number(t)||0]||"outline"),Ri=["outline","none","box"].indexOf(t)>=0?t:"outline",Ni=["normal","big","small"][Number(ee.playback.size)||0]||"normal",Pi||(Oi=!!ee.playback.subtitle),Jo(["cover","contain","16-9","4-3"][Number(ee.playback.screen)||0]||"contain"),to()}function Ui(){return["es","pt","en"][Number(ee.playback.subLang)||0]||"es"}function zi(e,t){var a=String(e||t||"").toLowerCase(),n=t||"es";return"es"===n?/^(es|spa|esp|lat|cast)|espa|latino|latin|castell/i.test(a):"pt"===n?/^(pt|por)|portu/.test(a):"en"===n&&/^(en|eng|ing)|ingl/.test(a)}function ji(e,t,a){var n=ee.playerItem;if(n&&n.id&&!(e<7)){var r=Date.now();if(a||!(r-Hi<15e3)){Hi=r;for(var i=ee.playerEpisode,o=String(n.id),l=[{id:o,title:n.title||n.name||"Contenido",poster:n.poster||n.cover||"",series:!!_(n),episodeId:i&&i.id?String(i.id):"",episodeNumber:i&&(i.number||i.seriesNumber)||"",position:Math.floor(e),duration:Math.floor(t||n.duration||0),updatedAt:r}],s=ne.history||[],c=0;c<s.length&&l.length<30;c++)String(s[c].id)!==o&&l.push(s[c]);ne.history=l,ie(te,ne)}}}var Wi=null;function Xi(e){var t=Wi;if(!t||String(t.id)!==String(e&&e.id))for(var a=ne&&ne.history||[],n=0;n<a.length;n++)if(String(a[n].id)===String(e&&e.id)){t=a[n];break}if(t&&e&&String(t.id)===String(e.id)){if(ee.resumePosition=Math.max(0,Number(t.position)||0),!t.episodeId||!e.episodes)return;for(var r=0;r<e.episodes.length;r++)if(String(e.episodes[r].id)===t.episodeId)return ee.detailEpisode=e.episodes[r],void(ee.playerEpisode=e.episodes[r])}}function $i(e){if(e){for(var t=0;t<u.length;t++)if(String(u[t].id)===String(e.id))return Wi=e,void Gn(u[t]);for(var a=c(e.title||""),n=0;n<u.length;n++){for(var r=u[n],i=r._catalogSeasons||[],o=!1,l=0;l<i.length;l++)if(String(i[l].id)===String(e.id)){o=!0;break}if(o||a&&c(r.title||"")===a)return Wi=e,void Gn(r)}var s=L({id:e.id,title:e.title,poster:e.poster,type:e.series?"teleplay":"movie",portal:!0},0);s._portal=!0,Wi=e,Gn(s)}}var Gi=[],Ji={},Ki=[],Qi={},Yi=null;function Zi(e){if(!e)return 0;var t=e.replace(",",".").split(":");return 3===t.length?3600*parseFloat(t[0])+60*parseFloat(t[1])+parseFloat(t[2]):0}function eo(e){var t=++qi;if(!e||!e.url)return Gi=[],void(ki&&(ki.innerHTML=""));try{var a=new XMLHttpRequest;a.open("GET",e.url,!0),a.onload=function(){t===qi&&a.status>=200&&a.status<300&&(Gi=function(e){var t=[];if(!e)return t;for(var a=e.replace(/\r\n/g,"\n").replace(/\r/g,"\n").split("\n\n"),n=0;n<a.length;n++){var r=a[n].trim().split("\n");if(r.length>=2){var i=-1!==r[0].indexOf("--\x3e")?r[0]:r[1],o=-1!==r[0].indexOf("--\x3e")?r.slice(1):r.slice(2);if(i&&-1!==i.indexOf("--\x3e")){var l=i.split("--\x3e"),s=Zi(l[0].trim()),c=Zi(l[1].trim()),d=o.join("<br>").replace(/<font[^>]*>/gi,"").replace(/<\/font>/gi,"").trim();d&&t.push({start:s,end:c,text:d})}}}return t}(a.responseText))},a.send()}catch(e){}}function to(){ki&&(ki.classList.remove("size-small","size-normal","size-big"),ki.classList.add("size-"+Ni),ki.classList.remove("color-white","color-yellow","color-cyan","color-lime","color-black"),ki.classList.add("color-"+Fi),ki.classList.remove("bg-outline","bg-none","bg-box"),ki.classList.add("bg-"+Ri))}function ao(e){if(ki)if("player"===ee.screen&&Oi&&Gi&&Gi.length){for(var t=null,a=0;a<Gi.length;a++)if(e>=Gi[a].start&&e<=Gi[a].end){t=Gi[a];break}if(t){var n='<span class="player-subtitles-text">'+t.text+"</span>";ki.innerHTML!==n&&(ki.innerHTML=n)}else""!==ki.innerHTML&&(ki.innerHTML="")}else""!==ki.innerHTML&&(ki.innerHTML="")}function no(){return"detail"===ee.screen?ee.detail||null:ee.playerItem||ee.detail||null}var ro="xuper_stream_modes_v1",io=function(){try{var e=localStorage.getItem("xuper_stream_modes_v1"),t=e?JSON.parse(e):{};return t&&"object"==typeof t?t:{}}catch(e){return{}}}();function oo(){try{var e=Object.keys(io);if(e.length>500){for(var t={},a=e.length-250;a<e.length;a++)t[e[a]]=io[e[a]];io=t}localStorage.setItem(ro,JSON.stringify(io))}catch(e){}}function lo(e,t){ee.streamMode=t?"smooth":"normal",so(e,t),Fl="",Nl="",ql=!1}function so(e,t){var a=uo(e);a&&(io[a]=!!t,oo())}var co="";function uo(e){if(!e)return"";if(_(e))return"series:"+(e.seriesContentId||e.seriesId||e.seasonId||e.id||"");var t=ho(e);return t&&t.id?t.id:e.id||""}function po(e){var t=uo(e);t&&io.hasOwnProperty(t)?ee.streamMode=io[t]?"smooth":"normal":ee.streamMode="smooth"===ee.playback.streamMode?"smooth":"normal"}function fo(e,t){lo(e,t)}function vo(){co="",Ei=0,Di=!1,ee.audioPreferenceCode=ee.audioPreferenceCode||"es-lat",ee.episodeBrowserPage=0,Ai=null,Oi=!1,Pi=!1,qi++,ee.trackIndex=0,Gi=[],ki&&(ki.innerHTML="")}function ho(e){return e&&_(e)?"player"===ee.screen&&ee.playerEpisode?ee.playerEpisode:ee.detailEpisode?ee.detailEpisode:e.episodes&&e.episodes[0]||null:null}function go(e){if(!e)return"";var t=ho(e);return t&&t.id?t.id:e.id||""}function mo(e,t){if(t=t||function(){},!e)return t(null);var a=go(e);if(!a)return t(null);if(Ji[a])return So(Ji[a]),t(Ji[a]);if(Qi[a])Qi[a].push(t);else{Qi[a]=[t];var n=ho(e),r={contentId:a},i=e.seasonId||e.id;n&&n.id&&i&&n.id!==i&&(r.seriesContentId=i),U("mediaInfo",r,function(e,t){var n=Qi[a]||[];delete Qi[a];var r=!e&&t&&!1!==t.returnValue?t:null;r&&(Ji[a]=r,So(r));for(var i=0;i<n.length;i++)try{n[i](r)}catch(e){}})}}function yo(e){var t=String(e||"").split(/[,\/]/),a=[],n=0;for(n=0;n<t.length;n++)t[n].trim()&&a.push(t[n].trim());return a}function bo(e){var t=String(e||"").toLowerCase().replace(/^\s+|\s+$/g,"");return/^(?:es|spa|esp)(?:[-_ ]?(?:419|lat|latam|la|mx|us|co|ar|cl|pe|ve|ec|uy|py|bo|do|pr))\b/.test(t)||/(?:latino|latam|américa latina|america latina)/.test(t)?"es-lat":/^(?:es|spa|esp)(?:[-_ ]?(?:es|españa|espana|castellano))\b/.test(t)||/(?:españa|espana|castellano)/.test(t)?"es-es":/^(?:es|spa|esp)\b/.test(t)?"es":/^(?:pt|por)\b/.test(t)?"pt":/^(?:en|eng|ing)\b/.test(t)?"en":/^(?:ja|jpn|jap)\b/.test(t)?"ja":t}function Co(e){var t=yo(e),a=["es","pt","en"][Number(ee.playback.audio)||0]||"es",n=0,r=-1;if(!t.length)return 0;if(Di&&ee.audioPreferenceCode)for(n=0;n<t.length;n++)if(bo(t[n])===ee.audioPreferenceCode)return n;if("es"===a){for(n=0;n<t.length;n++)if("es-lat"===bo(t[n]))return n;for(n=0;n<t.length;n++)if("es"===bo(t[n]))return n;for(n=0;n<t.length;n++)if("es-es"===bo(t[n]))return n}for(n=0;n<t.length;n++)if(zi(t[n],a)){r=n;break}return r>=0?r:0}function wo(e){for(var t=[],a=e&&e.subtitles||[],n=0;n<a.length;n++)t.push({lang:a[n].lang,url:a[n].url,format:a[n].format});return t.sort(function(e,t){return(/^(es|spa|esp)$/i.test(e.lang||"")?0:1)-(/^(es|spa|esp)$/i.test(t.lang||"")?0:1)}),t}function So(e){var t=wo(e);if(Pi){if(Oi){if(!t.length)return Oi=!1,Ai=null,void eo(null);var a=!1;if(Ai)for(var n=0;n<t.length;n++)if(t[n].url===Ai.url){Ai=t[n],a=!0;break}a||eo(Ai=t[0])}}else{if(!ee.playback.subtitle)return Oi=!1,Ai=null,void eo(null);if(!t.length)return Oi=!1,Ai=null,void eo(null);Oi=!0,Ai=t[0];for(var r=0;r<t.length;r++)if(zi(t[r].lang,Ui())){Ai=t[r];break}eo(Ai)}}function xo(){Ti&&clearTimeout(Ti),Ti=setTimeout(function(){ko()},8e3)}function Mo(){if(Jr||gl(),Jr){_i=!0,Li=!1,Xr(),_o(),Jr.classList.add("is-active"),ki&&ki.classList.add("shift-up"),mo(ee.playerItem,function(){_i&&_o()}),xo();var e=ee.playerItem,t=null;if(_(e)&&Yr){var a=Yr.querySelector(".psv-ep-btn");a&&(t=a)}t||(t=_(e)&&ii?ii:Zr),window.DialogManager?window.DialogManager.open("playSettingView",Jr,{returnFocus:Oe,initialFocus:t,fallbackFocus:function(){return"player"===ee.screen&&Oe&&Ct(Oe)?Oe:null},onClose:function(){Ti&&(clearTimeout(Ti),Ti=null),_i=!1,Jr&&(Jr.classList.remove("is-active"),Jr.style.display=""),ki&&ki.classList.remove("shift-up")}}):t&&kt(t)}}function ko(e){window.DialogManager&&window.DialogManager.isOpen("playSettingView")?window.DialogManager.close("playSettingView",!!e):(Ti&&(clearTimeout(Ti),Ti=null),_i=!1,Jr&&(Jr.classList.remove("is-active"),Jr.style.display=""),ki&&ki.classList.remove("shift-up"),!e&&("player"!==ee.screen||Li||kt(Oe)))}function _o(){var e=ee.focus?o(ee.focus,".psv-row"):null,t=e?e.id:"",a=e&&ee.focus?ee.focus.textContent:"";if(To(),ai&&ai.classList.remove("is-hidden"),Xo(),$o(),Lo(),_i&&t&&Jr)for(var n=Jr.querySelectorAll(".psv-row"),r=0;r<n.length;r++)if(n[r].id===t){for(var i=n[r].querySelectorAll(".focusable"),l=null,s=0;s<i.length;s++)if(i[s].textContent===a){l=i[s];break}var c=l||_t(n[r]);c&&kt(c,!0);break}}function Lo(){if(Jr){for(var e=Jr.querySelectorAll(".psv-row"),t=0;t<e.length;t++)e[t].classList.remove("is-row-focused");var a=ee.focus?o(ee.focus,".psv-row"):null;a&&a.classList.add("is-row-focused")}}function To(){if(Qr){var e=ee.playerItem;if(e&&_(e)){if(Qr.style.display="block",Yr){r(Yr);var t=Eo(e),n=t[ee.playerSeasonIndex]||t[0],i=n&&n.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?e.episodes:n&&n._episodes||e.episodes||[];if(i.length){for(var o=0,l=0;l<i.length;l++)if(ee.playerEpisode&&(i[l].id===ee.playerEpisode.id||i[l].number===ee.playerEpisode.number)){o=l;break}var s=Zn(i.length);(void 0===ee.playerEpisodeRange||ee.playerEpisodeRange>=s.length)&&(ee.playerEpisodeRange=Math.floor(o/20));for(var c=s[ee.playerEpisodeRange]||s[0],d=a("div","psv-episode-numbers scrollable"),u=c.start;u<c.end;u++)(function(e,t){var n=String(void 0!==e.number&&null!==e.number?e.number:t+1),r=a("button","psv-ep-btn focusable"+(t===o?" is-selected":""),n);r._activate=function(){Ro(e)},r._onMove=function(e){if("down"!==e)return!1;var t=document.getElementById("psv-player-row"),a=t?t.querySelector(".psv-btn")||_t(t):null;return!!a&&(kt(a),!0)},d.appendChild(r)})(i[u],u);Yr.appendChild(d);for(var p=a("div","psv-episode-ranges scrollable"),f=0;f<s.length;f++)(function(e,t){var n,r=a("button","psv-range-btn focusable"+(e===ee.playerEpisodeRange?" is-selected":""),t.start+1+"-"+t.end);r._activate=function(){ee.playerEpisodeRange=e,To();var t=Yr.querySelector(".psv-ep-btn");t&&kt(t)},r._onFocus=function(){xl(p,r)},r._onMove=(n=e,function(e){if("left"===e)return!(n>0&&p.children[n-1]&&(kt(p.children[n-1]),0));if("right"===e)return!(n+1<p.children.length&&p.children[n+1]&&(kt(p.children[n+1]),0));if("up"===e){var t=Yr.querySelector(".psv-ep-btn.is-selected")||Yr.querySelector(".psv-ep-btn");return!t||(kt(t),!0)}if("down"===e){var a=document.getElementById("psv-player-row"),r=a?a.querySelector(".psv-btn")||_t(a):null;return!!r&&(kt(r),!0)}return!1}),p.appendChild(r)})(f,s[f]);Yr.appendChild(p)}else Yr.appendChild(a("div","psv-selection-empty","Temporadas y episodios"))}}else Qr.style.display="none"}}function Eo(e){return e&&e.seasons&&e.seasons.length?e.seasons:[{id:e?e.id:"",number:1}]}function Do(e,t,a){return a=a||function(){},e&&t?t.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?(t._episodes=e.episodes,a(e.episodes)):t._episodes?a(t._episodes):t._loading?(t._wait=t._wait||[],void t._wait.push(a)):(t._loading=!0,t._wait=[a],void U("detail",{contentId:t.id},function(e,a){t._loading=!1;var n=!e&&a&&!1!==a.returnValue&&a.episodes?a.episodes:[];n.length&&(t._episodes=n);var r=t._wait||[];t._wait=[];for(var i=0;i<r.length;i++)try{r[i](n)}catch(e){}})):a([])}function Io(e,t,a){var n=t&&void 0!==t.number&&null!==t.number?t.number:a+1,r=String(t&&(t.title||t.name)||"").trim(),i=String(e&&e.title||"").trim().replace(/[\s\-–_]*[TtSs]\d+$/,"");return i&&0===r.indexOf(i)&&(r=r.substring(i.length)),(r=r.replace(/^[\s\-–_:.]+/,"").trim())&&!/^(?:[TtSs]?\d+[\s\-–_.:]*)+$/.test(r)||(r="Episodio "+n),r}function Ao(e){var t=String(e&&e.duration||"").trim(),a=/^(\d+):(\d+)(?::(\d+))?$/.exec(t);return a?a[3]?(parseInt(a[1],10)||0)+" h "+(parseInt(a[2],10)||0)+" min":(parseInt(a[1],10)||0)+" min":t}function Oo(){var e=ee.playerItem;if(e&&_(e)&&(_i&&ko(),oi||gl(),oi)){if(!(e.episodes&&e.episodes.length||e._detailsLoaded))return rs("Cargando capítulos…"),void G(e,function(){"player"===ee.screen&&(!ee.playerEpisode&&e.episodes&&e.episodes.length&&(ee.playerEpisode=e.episodes[0],ee.detailEpisode=e.episodes[0]),Oo())});!ee.playerEpisode&&e.episodes&&e.episodes.length&&(ee.playerEpisode=e.episodes[0],ee.detailEpisode=e.episodes[0],ee.playerSeasonIndex=ee.detailSeason||0),ee.episodeBrowserOpen=!0,ee.browserSeason=ee.playerSeasonIndex||0,oi.classList.add("is-active"),Gr(),function(){var e=ee.playerItem;if(e&&oi){var t=Eo(e);ee.browserSeason>=t.length&&(ee.browserSeason=0),ee.browserSeason<0&&(ee.browserSeason=0);var n=t[ee.browserSeason],i=t[ee.playerSeasonIndex]||t[0],o=ee.playerEpisode;if(li&&(li.textContent=e.title||""),si)if(o){var l=[];i&&i.number&&l.push("T"+i.number),o.number&&l.push("E"+o.number),si.textContent="Reproduciendo "+l.join(" ")+" · "+Io(e,o)}else si.textContent="Elige un episodio";pi&&(pi.textContent="Episodios · Temporada "+(n&&n.number||ee.browserSeason+1)),function(e,t){if(ci&&di){r(ci),di.style.display="flex";for(var n=0;n<t.length;n++)(function(e){var n=a("div","pe-season focusable","Temporada "+(t[e].number||e+1));e===ee.browserSeason&&n.classList.add("is-selected"),n._onFocus=function(){if(ci){var t=n.offsetLeft-ci.clientWidth/2+n.clientWidth/2;St(ci,Math.max(0,t),null,180)}ee.browserSeason!==e&&Fo(e,!1)},n._onMove=function(a){if("left"===a)return!(e>0&&ci&&ci.children[e-1])||(kt(ci.children[e-1]),!0);if("right"===a)return!(e<t.length-1&&ci&&ci.children[e+1])||(kt(ci.children[e+1]),!0);if("down"===a){var n=ui&&ui.querySelector(".pe-ep.is-current")||ui&&_t(ui);return!n||(kt(n),!0)}return!1},n._activate=function(){Fo(e,!0)},ci.appendChild(n)})(n)}}(0,t),No(e,n)}}();var t=(ui?ui.querySelector(".pe-ep.is-current"):null)||(ui?_t(ui):null)||(di&&"none"!==di.style.display?_t(ci):null);window.DialogManager?window.DialogManager.open("playerEpisodes",oi,{returnFocus:Oe,initialFocus:t,fallbackFocus:function(){return"player"===ee.screen&&Oe&&Ct(Oe)?Oe:null},onClose:function(){ee.episodeBrowserOpen=!1,oi&&oi.classList.remove("is-active")}}):t&&kt(t)}}function Po(e){window.DialogManager&&window.DialogManager.isOpen("playerEpisodes")?window.DialogManager.close("playerEpisodes",!!e):oi&&ee.episodeBrowserOpen&&(ee.episodeBrowserOpen=!1,oi.classList.remove("is-active"),!e&&"player"===ee.screen&&Oe&&kt(Oe))}function qo(e,t){var a=ee.playerItem;if(!a)return!1;var n=Eo(a)[ee.browserSeason],r=n&&n._episodes?n._episodes:[];if(!n||!r.length)return!1;var i=Math.ceil(r.length/20),o=Math.max(0,Math.min(i-1,(ee.episodeBrowserPage||0)+e));return o!==ee.episodeBrowserPage&&(ee.episodeBrowserPage=o,No(a,n),setTimeout(function(){var e=ui&&(ui.querySelectorAll(".pe-ep")[t||0]||_t(ui));e&&kt(e)},0),!0)}function No(e,t){if(ui&&t){r(ui);var n=t.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?e.episodes:t._episodes||[];if(!n.length)return ui.appendChild(a("div","pe-loading","Cargando episodios…")),void Do(e,t,function(a){if(ee.episodeBrowserOpen&&Eo(e)[ee.browserSeason]===t&&(No(e,t),o(ee.focus,"#pe-episodes"))){var n=ui.querySelector(".pe-ep.is-current")||_t(ui);n&&kt(n)}});var i=Math.max(0,Math.min(Math.ceil(n.length/20)-1,ee.episodeBrowserPage||0)),l=20*i,s=Math.min(n.length,l+20);ee.episodeBrowserPage=i;for(var c=l;c<s;c++)(function(t,n){var r=a("div","pe-ep focusable"),i=void 0!==t.number&&null!==t.number?t.number:n+1;r.appendChild(a("div","pe-num",String(i)));var o=a("div","pe-thumb"),l=a("div","pe-thumb-play");l.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path d="M11 6.5l15 9.5-15 9.5z" fill="currentColor"/></svg>',o.appendChild(l),r.appendChild(o);var s=a("div","pe-info");s.appendChild(a("div","pe-name",Io(e,t,n)));var c=[],d=Ao(t);d&&c.push(d),t.quality&&c.push(String(t.quality).split(",")[0].toUpperCase()),s.appendChild(a("div","pe-meta",c.join("   ·   "))),t.description&&s.appendChild(a("div","pe-desc",t.description)),r.appendChild(s);var u=ee.playerEpisode&&(ee.playerEpisode.id===t.id||void 0!==ee.playerEpisode.number&&ee.playerEpisode.number===t.number);r.appendChild(a("div","pe-badge","REPRODUCIENDO")),u&&r.classList.add("is-current"),r._onMove=function(e){var t=ui?ui.querySelectorAll(".pe-ep"):[],a=0;for(a=0;a<t.length&&t[a]!==r;a++);return"left"===e?(ci&&kt(ci.children[ee.browserSeason]||_t(ci)),!0):("right"===e||"down"===e)&&a===t.length-1&&l+1<Math.ceil(i.length/o)?qo(1,0):"left"===e||"right"===e},r._activate=function(){Ro(t)},ui.appendChild(r)})(n[c],c);n.length>20&&ui.appendChild(a("div","pe-loading","Capítulos "+(l+1)+"-"+s+" de "+n.length+" · usa → para ver más"))}}function Fo(e,t){var a=ee.playerItem,n=Eo(a);if(n[e]&&(ee.browserSeason=e,ee.episodeBrowserPage=0,function(){if(ci)for(var e=ci.children,t=0;t<e.length;t++)e[t].classList.toggle("is-selected",t===ee.browserSeason)}(),pi&&(pi.textContent="Episodios · Temporada "+(n[e].number||e+1)),No(a,n[e]),t)){var r=ui?ui.querySelector(".pe-ep.is-current")||_t(ui):null;r&&kt(r)}}function Ro(e){zo="";var t=ee.playerItem;if(t&&e){var a=Eo(t),n=a[ee.playerSeasonIndex];n&&n.id===(t.seasonId||t.id)&&t.episodes&&t.episodes.length&&(n._episodes=t.episodes);var r=void 0!==ee.playerSeasonIndex&&null!==ee.playerSeasonIndex?ee.playerSeasonIndex:ee.browserSeason||0,i=a[r];i&&(ee.detailSeason!==r&&(ee.detailSeason=r,ee.detailNeedsRebuild=!0),i.id&&(t.seasonId=i.id),i._episodes&&(t.episodes=i._episodes)),Po(),_i&&ko(),Bo(t,e)}}function Bo(e,t){if(e&&t){ee.playerItem=e,ee.playerEpisode=t,ee.detailEpisode=t,ee.playerSeasonIndex=ee.detailSeason||0,ee.resumePosition=0,Oe&&Pe&&Us(),Wo(e),ee.episodeSwitchTimer&&clearTimeout(ee.episodeSwitchTimer),ee.episodeSwitchSeq=(ee.episodeSwitchSeq||0)+1;var a=ee.episodeSwitchSeq;ns(),Vo(e,"Cargando capítulo "+(t&&(t.number||t.seriesNumber)||"")+"…"),rs("Cambiando capítulo…"),ee.episodeSwitchTimer=setTimeout(function(){ee.episodeSwitchTimer=null,a===ee.episodeSwitchSeq&&("player"===ee.screen||"detail"===ee.screen)&&ds(e,t)},600)}}var Ho=null;function Vo(e,t){if(He||(He=n("next-episode-loading")),He){var a=e&&(e.backdrop||e.landscape||e.poster)||"";He.style.backgroundImage=a?'url("'+String(a).replace(/"/g,"%22")+'")':"";var r=He.querySelector(".next-episode-loading-text");r&&(t?r.innerHTML=t:e&&e.title?r.innerHTML="Cargando "+e.title+"…":r.innerHTML="Cargando…"),He.classList.add("is-active"),Ho&&clearTimeout(Ho),Ho=setTimeout(function(){Ho=null,Uo()},3500)}}function Uo(){Ho&&(clearTimeout(Ho),Ho=null),He||(He=n("next-episode-loading")),He&&(He.classList.remove("is-active"),He.style.backgroundImage="")}var zo="",zoAt=0,zoPrem="";function _sameEp(a,b){if(!a)return!0;if(!b)return!1;if(null!=a.id&&null!=b.id&&String(a.id)===String(b.id))return!0;if(null!=a.number&&null!=b.number&&String(a.number)===String(b.number))return!0;return!1}function jo(){var e=ee.playerItem;if(!e||!_(e)||"player"!==ee.screen)return;var t=0;Fe&&(t=Il?Al+(Fe.currentTime||0):Fe.currentTime||0);var i=ee.playerEpisode,tag="";if(i){null!=i.id&&""!==i.id?tag=String(i.id):null!=i.number&&(tag="n"+String(i.number))}var n=String(e.id||"")+"|"+tag;if(t>0&&t<60&&zoPrem!==n)return zoPrem=n,ee.resumePosition=Math.floor(t),console.warn("[vod] onended prematuro a los "+Math.round(t)+"s. Reconectando capítulo actual..."),rs("Reconectando vídeo…"),void vl();if(n&&n===zo&&Date.now()-zoAt<9e4)return console.warn("[vod] Bloqueado salto repetido para capítulo "+n),void rs("No se pudo avanzar al siguiente capítulo");var r=function(e){var t=Eo(e),a=t[ee.playerSeasonIndex]||t[0];return a?a.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?e.episodes:a._episodes||[]:[]}(e);!r.length&&e.episodes&&e.episodes.length&&(r=e.episodes);for(var o=-1,l=0;l<r.length;l++)if(_sameEp(r[l],i)){o=l;break}if(o<0)return console.warn("[vod] capítulo actual fuera de la lista; no se puede avanzar"),void rs("No se pudo identificar el siguiente capítulo");for(var nx=-1,k=o+1;k<r.length;k++)if(!_sameEp(r[k],i)){nx=k;break}if(zo=n,zoAt=Date.now(),nx>=0)return Vo(e,"El siguiente capítulo se está<br>cargando..."),void Bo(e,r[nx]);var d=Eo(e),u=(ee.playerSeasonIndex||0)+1,p=d[u];if(!p)return rs("No hay más capítulos"),void Uo();Vo(e,"El siguiente capítulo se está<br>cargando...");var f=i;Do(e,p,function(t){if(ee.playerItem===e&&ee.playerEpisode===f&&"player"===ee.screen){if(t&&t.length){for(var first=0;first<t.length&&_sameEp(t[first],f);)first++;if(first<t.length){ee.detailSeason=u,ee.playerSeasonIndex=u,e.seasonId=p.id||e.seasonId,e.episodes=t,p._episodes=t,Bo(e,t[first]);return}}rs("No hay más capítulos"),Uo()}})}function Wo(e){if(Se)for(var t=Se.querySelectorAll(".detail-episode"),a=0;a<t.length;a++){var n=!(!t[a]._ep||!ee.detailEpisode||t[a]._ep.id!==ee.detailEpisode.id);t[a].classList.toggle("is-playing",n)}}function Xo(){var e="relay"===ee.streamMode||"smooth"===ee.streamMode;if(ei){ei.classList.toggle("is-selected",e);var t=ei.querySelector(".psv-check");t&&(t.style.display=e?"block":"none")}if(ti){ti.classList.toggle("is-selected",!e);var a=ti.querySelector(".psv-check");a&&(a.style.display=e?"none":"block")}Vs()}function $o(){if(ri)for(var e=ri.querySelectorAll(".psv-btn"),t=0;t<e.length;t++){var a=e[t].getAttribute("data-aspect")===Bi;e[t].classList.toggle("is-selected",a);var n=e[t].querySelector(".psv-check");n&&(n.style.display=a?"block":"none")}}function Go(){if(Fe){var e=Fe.videoWidth||0,t=Fe.videoHeight||0;if("contain"===Bi&&e>0&&t>0){var a=Math.min(1920/e,1080/t),n=Math.round(e*a),r=Math.round(t*a);Fe.style.width=n+"px",Fe.style.height=r+"px",Fe.style.left=Math.round((1920-n)/2)+"px",Fe.style.top=Math.round((1080-r)/2)+"px"}else Fe.style.width="",Fe.style.height="",Fe.style.left="",Fe.style.top=""}}function Jo(e,t){if(Bi=e||"contain",Fe&&(Fe.classList.remove("aspect-cover","aspect-contain","aspect-16-9","aspect-4-3"),Fe.classList.add("aspect-"+Bi)),t){var a=["cover","contain","16-9","4-3"].indexOf(Bi);a>=0&&(ee.playback.screen=a,oe())}Go(),$o()}function Ko(e){if(Kr||gl(),Kr){Ti&&(clearTimeout(Ti),Ti=null),Li=!0,Yi=ee.focus;var t=e||no();"detail"===ee.screen&&(t=ee.detail||t),Yo(),Zo(),to(),Kr.classList.add("is-active"),mo(t,function(){Li&&(Yo(),Zo())});var a=fi&&fi.querySelector(".focusable")||vi||Mi;_i&&Jr&&(Jr.style.display="none"),window.DialogManager?window.DialogManager.open("playSettings",Kr,{returnFocus:Yi,initialFocus:a,fallbackFocus:function(){return _i&&Zr&&Ct(Zr)?Zr:"player"===ee.screen&&Oe&&Ct(Oe)?Oe:null},onClose:function(){Li=!1,Kr&&Kr.classList.remove("is-active"),_i&&(Jr&&(Jr.style.display=""),Zr&&kt(Zr),xo()),Yi=null}}):a&&kt(a)}}function Qo(){window.DialogManager&&window.DialogManager.isOpen("playSettings")?window.DialogManager.close("playSettings"):(Li=!1,Kr&&Kr.classList.remove("is-active"),_i?(Jr&&(Jr.style.display=""),Zr&&kt(Zr),xo()):Yi&&Ct(Yi)?kt(Yi):"player"===ee.screen&&kt(Oe),Yi=null)}function Yo(){if(fi){r(fi);var e=Ji[go(no())];e&&!Di&&(Ei=Co(e.audio));var t=function(e){for(var t=[],a=yo(e&&e.audio),n=0;n<a.length;n++){var r=a[n].trim();r&&t.push({index:n,code:r,label:el(r)})}return t}(e);t.length||(t=[{index:Ei||0,label:"Español"}]);for(var n=0;n<t.length;n++)(function(e){var t=a("button","dps-btn focusable");t.textContent=e.label,Ei===e.index&&t.classList.add("is-selected"),t._activate=function(){al(e.index),Yo(),xo()},fi.appendChild(t)})(t[n])}}function Zo(){var e=wo(Ji[go(no())]);if(function(){if(Ci){r(Ci);var e,t,n=window.__xuperStreamInfo||null,i=Ji[go(no())],o=i&&i.tracks||n&&n.availableTracks||[],l=pl(),s=[],c={};for(e=0;e<o.length;e++)(t=Number(o[e]&&o[e].height)||0)&&(!l&&t>=2e3||c[t]||(c[t]=!0,s.push(t)));c[1080]||(c[1080]=!0,s.push(1080)),c[720]||(c[720]=!0,s.push(720)),s.sort(function(e,t){return t-e});var d=ee.playback.quality||"auto",u=[{label:"Automática",value:"auto"}];for(e=0;e<s.length;e++)u.push({label:s[e]>=2e3?"4K":s[e]+"p",value:String(s[e])});var p=!1;for(e=0;e<u.length;e++)u[e].value===d&&(p=!0);for(p||u.push({label:/^\d+$/.test(d)?/^(?:2160|2000)$/.test(d)?"4K":d+"p":d,value:d}),e=0;e<u.length;e++)(function(e){var t=a("button","dps-btn focusable",e.label);t.setAttribute("data-quality",e.value),e.value===d&&t.classList.add("is-selected"),t._activate=function(){ee.playback.quality=e.value,ee.trackIndex=0,oe(),Zo(),"player"===ee.screen&&"vod"===ee.playerMode&&(rs("Cambiando calidad a "+e.label+"…"),vl())},Ci.appendChild(t)})(u[e])}}(),vi){var t=vi.parentNode;t&&t.classList.toggle("is-hidden",!e.length),vi.classList.toggle("is-on",Oi);var n=vi.querySelector(".dps-switch-text");n&&(n.textContent=Oi?"ON":"OFF")}if(hi&&hi.classList.toggle("is-visible",Oi&&e.length>0),gi&&gi.classList.toggle("is-visible",Oi&&e.length>0),mi&&mi.classList.toggle("is-visible",Oi&&e.length>0),yi&&yi.classList.toggle("is-visible",Oi&&e.length>0),Oi){if(wi){r(wi);for(var i=0;i<e.length;i++)(function(e){var t=a("button","dps-btn focusable");t.textContent=el(e.lang||"Sub"),Ai&&Ai.url===e.url&&t.classList.add("is-selected"),t._activate=function(){Ai=e,Oi=!0,Pi=!0,eo(e),Zo(),xo()},wi.appendChild(t)})(e[i])}if(Si)for(var o=Si.querySelectorAll(".dps-btn"),l=0;l<o.length;l++){var s=o[l].getAttribute("data-size");o[l].classList.toggle("is-selected",s===Ni)}if(xi)for(var c=xi.querySelectorAll(".dps-btn"),d=0;d<c.length;d++){var u=c[d].getAttribute("data-style");c[d].classList.toggle("is-selected",u===Fi)}if(bi)for(var p=bi.querySelectorAll(".dps-btn"),f=0;f<p.length;f++){var v=p[f].getAttribute("data-bg");p[f].classList.toggle("is-selected",v===Ri)}}}function el(e){var t=String(e||"").toLowerCase().replace(/^\s+|\s+$/g,""),a=t.split(/[-_]/)[0],n=bo(t);return"es-lat"===n?"Español latino":"es-es"===n?"Español España":/^(spa|esp|es|castellano|latino|lat|latam)$/.test(a)?"Español":/^(eng|ing|en)$/.test(a)?"Inglés":/^(jpn|jap|ja)$/.test(a)?"Japonés":/^(kor|cor|ko)$/.test(a)?"Coreano":/^(por|pt)$/.test(a)?"Portugués":/^(fra|fre|fr|franc)$/.test(a)?"Francés":/^(ita|it)$/.test(a)?"Italiano":/^(deu|ger|de)$/.test(a)?"Alemán":/^(chi|zho|zh)$/.test(a)?"Chino":a?a.charAt(0).toUpperCase()+a.slice(1):"Pista"}function tl(e){if(!Fe)return!1;var t;try{t=Fe.audioTracks}catch(e){return!1}if(!t||!t.length||!(e>=0&&e<t.length))return!1;try{for(var a=0;a<t.length;a++)t[a].enabled=a===e;return!0}catch(e){return!1}}function al(e){var t=Ji[go(no())],a=yo(t&&t.audio),n=a[e]?bo(a[e]):"";if(ee.audioPreferenceCode=n,Ei=e,Di=!0,"player"===ee.screen&&Fe)if("relay"===ee.streamMode||"smooth"===ee.streamMode)if(Il){var r=Al+(Fe.currentTime||0);ss(Il+"?start="+Math.floor(r)+"&a="+e)}else vl();else tl(e)?(Ii=Date.now()+5e3,rs("Idioma cambiado")):(rs("Activando Modo Fluido para idioma "+(el(n)||"seleccionado")+"…"),ee.streamMode="smooth",vl())}window.__xuperSetAudio=al;window.__xuperSetRelayState=function(e,t){Il=String(e||"").split("?")[0],Al=Math.max(0,Number(t)||0)};window.__xuperSetAspect=Jo;var nl=null,rl=null,il=!1,ol="",ll=0,sl=null;function cl(){try{return JSON.parse(window.PalmSystem&&window.PalmSystem.deviceInfo||"{}")||{}}catch(e){return{}}}function dl(){if(null!==sl)return sl;var e="";try{window.webOS&&window.webOS.systemInfo&&window.webOS.systemInfo.version&&(e=String(window.webOS.systemInfo.version))}catch(t){e=""}if(!e&&window.PalmSystem&&window.PalmSystem.deviceInfo)try{var t=window.PalmSystem.deviceInfo;"string"==typeof t&&(t=JSON.parse(t)),t&&(t.platformVersion?e=String(t.platformVersion):t.version?e=String(t.version):void 0!==t.platformVersionMajor&&null!==t.platformVersionMajor?e=String(t.platformVersionMajor)+"."+String(t.platformVersionMinor||0):t.sdkVersion&&(e=String(t.sdkVersion)))}catch(t){e=""}if(!e&&navigator&&navigator.userAgent){var a=/(?:webOS|Web0S)[ \/]([0-9]+(?:\.[0-9]+)?)/i.exec(navigator.userAgent);a&&a[1]&&(e=a[1])}!e&&navigator&&navigator.userAgent&&(/Chrome\/38\./i.test(navigator.userAgent)?e="3.0":/Chrome\/53\./i.test(navigator.userAgent)?e="3.5":/Chrome\/68\./i.test(navigator.userAgent)&&(e="4.0"));var n=parseFloat(e);return sl=isNaN(n)?0:n}function ul(){if("boolean"==typeof nl)return nl;var e=cl(),t=Number(e.platformVersionMajor)||0,a=String(e.modelName||"");if(/^Windows PC$/i.test(a))return nl=!1,!1;if(/LJ55|LJ54|LJ50|LJ51|LJ52|LF59|LF63|LH57|LH59|LH60/i.test(a))return nl=!1,!1;nl=!t||t>=4||/OLED|^\d{2}(UB|UF|UH|UJ|SJ|EG|EF|EC9)/i.test(a);try{nl||!window.webOS||!webOS.deviceInfo||webOS.deviceInfo(function(e){e&&e.uhd&&(nl=!0)})}catch(e){}return nl}function pl(){return rl=!1,!1}try{ul(),pl()}catch(a){}function fl(){var e=ee.playerItem;if(!e)return!1;var t=go(e)+"|"+(ee.playerEpisode&&ee.playerEpisode.id||"");t!==ol&&(ol=t,ll=0);var a=window.__xuperStreamInfo&&window.__xuperStreamInfo.availableTracks||[],n=(ee.trackIndex||0)+1;if(ll>=2||n>=a.length)return!1;ll++,ee.trackIndex=n;var r=a[n]||{};return rs("Probando otra copia compatible"+(r.height?" ("+r.height+"p "+(r.codec||"")+")":"")+"…"),setTimeout(function(){"vod"===ee.playerMode&&ee.playerItem===e&&vl()},0),!0}function vl(){if(Fe){var e=Il?Al+(Fe.currentTime||0):Fe.currentTime||0,t=ee.playerItem;ns(),rs("Cambiando reproductor…"),cs(t,function(t){if(t){if(-1!==t.indexOf(":8795/s/"))ss(Rl(t,e,Ei?"a="+Ei:""));else if(ss(t),e>0)try{Fe.currentTime=e}catch(e){}}else ee.streamError||rs("Sin fuente de reproducción")})}}function hl(e){if("vod"===ee.playerMode&&Fe&&$e){var t=Zl();if(t&&!(t<=0)){var a=$e.getBoundingClientRect();if(a&&!(a.width<=0)){var n=e.clientX;if("number"==typeof n&&!isNaN(n)){var r=Math.max(0,Math.min(1,(n-a.left)/a.width)),i=Math.max(0,Math.min(t-2,Math.floor(r*t))),o=i-Yl();Math.abs(o)>=1&&(Ur(o),Hr(i,t)),Wr(),kt($e,!0)}}}}}function gl(){if(Oe=n("player-stage"),Pe=n("player-infobar"),Ue=n("player-vod-infobar"),qe=n("player-channels"),st=n("player-categories"),ct=n("pcat-grid"),dt=n("pcat-sub"),(Fe=n("player-video"))&&Fe.addEventListener("loadedmetadata",Go),Be=n("player-status"),He=n("next-episode-loading"),Ve=n("player-mode-hint"),Qe=n("player-osd-icon"),Re=Oe?Oe.querySelector(".player-frame"):null,ze=n("vod-infobar-poster"),je=n("vod-infobar-title"),We=n("vod-time-current"),Xe=n("vod-time-total"),$e=n("vod-seekbar"),Ge=n("vod-seek-progress"),Je=n("vod-seek-buffered"),Ke=n("vod-seek-thumb"),$e&&($e.classList.add("focusable"),$e._activate=function(e){e&&"number"==typeof e.clientX?hl(e):es(!0)},$e.addEventListener("click",function(e){hl(e),e.stopPropagation()}),$e._onMove=function(e){return"left"===e?(as(-1),!0):"right"===e?(as(1),!0):("down"===e||"up"===e)&&(es(!1),!0)}),$e&&$e.parentNode&&$e.parentNode.addEventListener&&$e.parentNode.addEventListener("click",function(e){(e.target===$e||$e&&$e.contains(e.target)||e.target===$e.parentNode)&&(hl(e),e.stopPropagation())}),Jr=n("player-playsetting-view"),Qr=n("psv-sec-selection"),Yr=n("psv-episodes-row"),ii=n("psv-btn-episodes"),Zr=n("psv-btn-config"),ei=n("psv-btn-p1"),ti=n("psv-btn-p2"),ai=n("psv-sec-audio"),n("psv-sec-quality"),n("psv-quality-row"),n("psv-sec-aspect"),n("psv-sec-player"),ni=n("psv-btn-feedback"),ri=n("psv-aspect-row"),oi=n("player-episodes"),li=n("pe-title"),si=n("pe-sub"),ci=n("pe-seasons"),di=n("pe-seasons-col"),ui=n("pe-episodes"),pi=n("pe-season-label"),ii&&(ii._activate=function(){Oo()}),ni&&(ni._activate=function(){xo()}),Zr&&(Zr._activate=function(){Ko()}),ei&&(ei._activate=function(){fo(no(),!0),Xo(),xo(),vl()}),ti&&(ti._activate=function(){fo(no(),!1),Xo(),xo(),vl()}),ri)for(var e=ri.querySelectorAll(".psv-btn"),t=0;t<e.length;t++)(function(e){e._activate=function(){Jo(e.getAttribute("data-aspect"),!0)}})(e[t]);if(Kr=n("dialog-playsettings"),fi=n("dps-audio-options"),vi=n("dps-sub-switch"),hi=n("dps-row-lang"),gi=n("dps-row-size"),mi=n("dps-row-style"),yi=n("dps-row-bg"),wi=n("dps-lang-options"),Si=n("dps-size-options"),xi=n("dps-style-options"),bi=n("dps-bg-options"),Ci=n("dps-quality-options"),Mi=n("dps-btn-exit"),ki=n("player-subtitles"),vi&&(vi._activate=function(){if(Pi=!0,Oi=!Oi){var e=wo(Ji[go(no())]);!Ai&&e.length&&(Ai=e[0]),Ai&&eo(Ai)}else eo(null);ee.playback.subtitle=Oi,oe(),Zo(),xo()}),Si)for(var i=Si.querySelectorAll(".dps-btn"),o=0;o<i.length;o++)(function(e){e._activate=function(){Ni=e.getAttribute("data-size")||"normal",to(),Zo()}})(i[o]);if(xi)for(var l=xi.querySelectorAll(".dps-btn"),s=0;s<l.length;s++)(function(e){e._activate=function(){Fi=e.getAttribute("data-style")||"white",ee.playback.style=Fi,oe(),to(),Zo()}})(l[s]);if(bi)for(var c=bi.querySelectorAll(".dps-btn"),d=0;d<c.length;d++)(function(e){e._activate=function(){Ri=e.getAttribute("data-bg")||"outline",ee.playback.subtitleBg=Ri,oe(),to(),Zo()}})(c[d]);Mi&&(Mi._activate=function(){Qo()}),to(),Vi(),setInterval(function(){Fe&&!ee.streamError&&Be&&Be.classList.contains("is-active")&&(Fe.paused||Fe.readyState<2||(Fe.currentTime||0)<=0||rs(""))},2e3),r(Pe),r(qe),Oe.classList.add("focusable"),Oe._onMove=function(e){return"vod"===ee.playerMode?"left"===e?(Ur(-10),!0):"right"===e?(Ur(10),!0):"down"===e?(Mo(),!0):"up"===e&&(ts(),!0):"left"===e?(js(),!0):"right"===e?(Ws(),!0):"up"===e?(Ja(ee.channel-1),!0):"down"===e&&(Ja(ee.channel+1),!0)},Oe._activate=function(){"vod"!==ee.playerMode?ee.infobar?Xr():Wr():zr()},Pe.appendChild(a("div","pi-logo")),Pe.appendChild(a("div","pi-index"));var u=a("div","pi-namerow"),p=a("div","pi-name");u.appendChild(p);var f=a("div","pi-uhd");f.style.left="20px",u.appendChild(f),Pe.appendChild(u),Pe.appendChild(a("div","pi-date")),Pe.appendChild(a("div","pi-range")),Pe.appendChild(a("div","pi-now")),Pe.appendChild(a("div","pi-next"));var v=a("div","pi-seek");v.appendChild(a("div","bar")),Pe.appendChild(v),Pe.appendChild(a("div","pi-menu","info")),Pe.appendChild(a("div","pi-quality","HD")),Pe.appendChild(a("div","pi-scale","Normal")),Pe.appendChild(a("div","pi-func","Selecion de función"));for(var h=a("div","pi-actions"),g=[{label:"Anterior",right:333,w:67},{label:"Formato",right:249,w:120},{label:"Favorito",right:219,w:67}],m=0;m<g.length;m++){var y=g[m];if(!y.hidden){var b=a("div","pi-act focusable",y.label);b.style.width=1.5*y.w+"px",b.style.left=1920-1.5*y.right-1.5*y.w+"px",b._kind=y.label,b._activate=function(e){return function(){if("Anterior"===e)Ja(ee.channel-1);else if("Formato"===e){var t=Pe.querySelector(".pi-scale");t.textContent="Normal"===t.textContent?"16:9":"16:9"===t.textContent?"4:3":"Normal",zs()}else if("Favorito"===e){var a=J[ee.channel];if(a){var r=ue(a);a.fav=r;if(Aa&&!r)__xSetFav(!0,{key:"",keepKey:!1,index:ee.channel});else Ll(ee.channel);Qa(r?"Canal agregado a favoritos":"Canal quitado de favoritos")}}}}(y.label),h.appendChild(b)}}Pe.appendChild(h);var C=a("div","pc-header"),w=a("div","pc-title-row"),S=a("div","pc-title","Canales de TV"),x=a("span","pc-cat-badge",ga?ga.name:"Todos"),M=a("div","pc-toolbar"),k=a("button","pc-toolbar-btn pc-btn-search focusable"),_=a("button","pc-toolbar-btn pc-btn-fav focusable"),L=a("button","pc-toolbar-btn pc-btn-all focusable"),T=a("button","pc-toolbar-btn pc-btn-filter focusable");w.appendChild(S),w.appendChild(x),C.appendChild(w),k.setAttribute("aria-label","Buscar canales"),k.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="13" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 19l8 8" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg><span>Buscar</span>',_.setAttribute("aria-label","Canales favoritos"),_.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l4 8 9 1-6.5 6 1.7 9L16 22.5 7.8 27l1.7-9L3 12l9-1z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></svg><span>Favoritos</span>',_.classList.toggle("is-active",Aa),L.setAttribute("aria-label","Todos los canales"),L.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M7 16h18M16 7v18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="16" cy="16" r="12" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>Todos</span>',T.setAttribute("aria-label","Categorías de canales"),T.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 8h22M5 16h22M5 24h22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="11" cy="8" r="3" fill="currentColor"/><circle cx="22" cy="16" r="3" fill="currentColor"/><circle cx="15" cy="24" r="3" fill="currentColor"/></svg><span>Categorías</span>',k._activate=function(){yl(k)},_._activate=function(){__xSetFav(!Aa),Qa(Aa?"Mostrando canales favoritos":"Mostrando todos los canales"),kt(_)},L._activate=function(){Ba(L)},T._activate=function(){wl(T)},k._onMove=function(e){return"right"===e?(kt(_),!0):"down"===e&&_l()},_._onMove=function(e){return"left"===e?(kt(k),!0):"right"===e?(kt(L),!0):"down"===e&&_l()},L._onMove=function(e){return"left"===e?(kt(_),!0):"right"===e?(kt(T),!0):"down"===e&&_l()},T._onMove=function(e){return"left"===e?(kt(L),!0):"right"===e||"up"===e||"down"===e&&_l()},M.appendChild(k),M.appendChild(_),M.appendChild(L),M.appendChild(T),C.appendChild(M),(Ne=a("div","pc-recent")).id="pc-recent",Ne.style.display="none",C.appendChild(Ne),qe.appendChild(C);var E=a("div","pc-categories scrollable");E.id="pc-categories",qe.appendChild(E),qe.appendChild(a("div","pc-div"));var D=a("div","pc-list scrollable");qe.appendChild(D),bl(),Ll();var I=a("div","pc-menu");I.appendChild(a("div","ic")),I.appendChild(a("div","l1","[OK] Reproducir  •  [AMARILLO / →] Favorito")),I.appendChild(a("div","l2","[SALIR] Pantalla completa  •  ← Menú")),qe.appendChild(I)}function ml(e){var t=qe&&qe.querySelector(".pc-search-box");Pa=!1,qe&&qe.classList&&qe.classList.remove("pc-searching"),qa&&qa.blur&&qa.blur(),qa=null,t&&t.parentNode&&t.parentNode.removeChild(t),Ll(ee.channel),e&&kt(e)}function yl(e){if(qe)if(Pa)ml(e);else{Pa=!0;var t=a("div","pc-search-box"),n=a("label","pc-search-label","Buscar canal"),r=document.createElement("input"),i=a("button","pc-search-clear focusable","Limpiar");r.type="search",r.className="pc-search-input focusable",r.placeholder="Escribe el nombre del canal",r.value=Oa,r._onMove=function(t){return"left"===t||"up"===t?(ml(e),!0):"down"===t&&function(){var e=Ka(),t=e.indexOf(ee.channel)>=0?ee.channel:e[0];return void 0!==t&&Ml(t),!0}()},r._activate=function(){Ll(ee.channel)},r.addEventListener("input",function(){Oa=r.value||"",Ll(ee.channel)}),i._activate=function(){r.value="",Oa="",Ll(ee.channel),kt(r)},i._onMove=function(e){if("left"===e)return kt(r),!0;if("down"===e){var t=Ka(),a=t.indexOf(ee.channel)>=0?ee.channel:t[0];return void 0!==a&&Ml(a),!0}return!1},n.appendChild(r),t.appendChild(n),t.appendChild(i),qe.appendChild(t),qe.classList.add("pc-searching"),qa=r,Ll(ee.channel),kt(r),setTimeout(function(){try{r.focus()}catch(e){}},0)}}var xpPlutoCat={id:"pluto_tv",name:"Pluto TV",channels:null},xpPlutoChannels=null;
var xpPlexCat={id:"plex_tv",name:"Plex TV",channels:null},xpPlexChannels=null;
var xpSourceActive=false,xpTvSnapshot=null,xpSourceGen=0,xpSourceReturnTab=null;
function xpRememberTv(){
  if(xpSourceActive)return;
  xpTvSnapshot={list:__xLiveBase.slice(),channel:Aa?((__xFavReturn&&__xFavReturn.index)||0):ee.channel,key:(Aa&&J[ee.channel])?se(J[ee.channel]):"",fav:!!Aa};
}
function xpRestoreTv(){
  if(!xpSourceActive)return;
  xpSourceActive=false;
  xpSourceGen++;
  for(var k=0;k<et.length;k++)et[k].classList.remove("xp-source-tab");
  var snap=xpTvSnapshot;
  xpTvSnapshot=null;
  if(snap&&snap.list&&snap.list.length){
    Aa=!1;J=__xLiveBase;__xFavReturn=null;
    __xLiveBase.splice(0,__xLiveBase.length);
    for(var i=0;i<snap.list.length;i++)__xLiveBase.push(snap.list[i]);
    ee.channel=Math.max(0,Math.min(snap.channel||0,__xLiveBase.length-1));
    ga=ha&&ha.length?ha[0]:null;
    if(snap.fav){__xSetFav(true,{silent:true,key:snap.key||""});if(!J.length)__xSetFav(false,{silent:true})}
    $a(Aa);Ll();
    try{bl()}catch(e){}
    try{Va(J[ee.channel])}catch(e){}
  }
}
function xpShowSource(cat,channels,tabEl){
  xpRememberTv();
  cat.channels=channels||[];
  var gen=++xpSourceGen;
  Ua(cat,function(){
    if(gen!==xpSourceGen)return;
    try{
      if(ee.screen==="player"){
        try{Fe&&Fe.pause()}catch(e){}
        try{Fe&&Fe.removeAttribute("src");Fe&&Fe.load()}catch(e){}
        try{ee.channelsOpen&&Ws()}catch(e){}
        ee.infobar=!1;ee.vodInfobarVisible=!1;
      }
      qt("home");if(!xpSourceActive)xpSourceReturnTab=ee.tab;Zt(0,!1);
      for(var i=0;i<et.length;i++)et[i].classList.toggle("xp-source-tab",!!tabEl&&et[i]===tabEl);
      xpSourceActive=true;
      $a(Aa);Ll();
      try{Va(J[ee.channel])}catch(e){}
    }catch(e){}
  });
}
function xpOpenPluto(tabEl){
  if(xpPlutoChannels&&xpPlutoChannels.length){xpShowSource(xpPlutoCat,xpPlutoChannels,tabEl);return}
  try{rs("Cargando Pluto TV…")}catch(e){}
  U("plutoChannels",{},function(err,res){
    if(err||!res||!res.channels||!res.channels.length){try{rs("")}catch(e){}Qa("Pluto TV no disponible en este momento");return}
    xpPlutoChannels=res.channels;
    try{rs("")}catch(e){}
    xpShowSource(xpPlutoCat,xpPlutoChannels,tabEl);
  });
}
function xpOpenPlex(tabEl){
  if(xpPlexChannels&&xpPlexChannels.length){xpShowSource(xpPlexCat,xpPlexChannels,tabEl);return}
  try{rs("Cargando Plex TV…")}catch(e){}
  U("plexChannels",{},function(err,res){
    if(err||!res||!res.channels||!res.channels.length){try{rs("")}catch(e){}Qa("Plex TV no disponible en este momento");return}
    xpPlexChannels=res.channels;
    try{rs("")}catch(e){}
    xpShowSource(xpPlexCat,xpPlexChannels,tabEl);
  });
}
var xpFreeTvCache={},xpFreeTvSection="moviessectionespanol",xpFreeTvOverlay=null,xpFreeTvKeyHandler=null;
var xpFreeTvTabs=[
  {key:"moviessectionespanol",label:"Películas"},
  {key:"seriessectionespanol",label:"Series"},
  {key:"venezuelasection",label:"Venezuela"},
  {key:"spainsection",label:"España"},
  {key:"kidssection",label:"Kidz"},
  {key:"zonadeterrorsection",label:"Terror"}
];
function xpOpenFreeTv(){
  if(xpFreeTvOverlay){
    xpFreeTvOverlay.classList.add("is-open");
    xpFreeTvAttachKeys();
    xpFreeTvLoad(xpFreeTvSection);
    return;
  }
  var ov=a("div","ftv-overlay is-open");
  xpFreeTvOverlay=ov;
  var shell=a("div","ftv-shell");
  var head=a("div","ftv-head");
  head.appendChild(a("div","ftv-brand","FreeTV"));
  var tabs=a("div","ftv-tabs");
  var close=a("button","ftv-close focusable","×");
  close._activate=function(){xpCloseFreeTv()};
  head.appendChild(tabs);
  head.appendChild(close);
  shell.appendChild(head);
  var status=a("div","ftv-status","");
  shell.appendChild(status);
  var body=a("div","ftv-body scrollable");
  shell.appendChild(body);
  shell.appendChild(a("div","ftv-foot","El catálogo es de FreeTV. El vídeo está protegido con DRM, así que al elegir un título se abre en tu navegador para reproducirlo."));
  ov.appendChild(shell);
  document.getElementById("app").appendChild(ov);
  ov._body=body;
  ov._status=status;
  ov._tabEls=[];
  xpFreeTvTabs.forEach(function(tab){
    var el=a("div","ftv-tab focusable",tab.label);
    el._tab=tab;
    el._activate=function(){xpFreeTvLoad(tab.key)};
    tabs.appendChild(el);
    ov._tabEls.push(el);
  });
  ov.addEventListener("click",function(ev){
    if(ev.target===ov)xpCloseFreeTv();
  });
  xpFreeTvAttachKeys();
  xpFreeTvLoad(xpFreeTvSection);
}
function xpFreeTvAttachKeys(){
  if(xpFreeTvKeyHandler||!xpFreeTvOverlay)return;
  xpFreeTvKeyHandler=function(ev){
    var ov=xpFreeTvOverlay;
    if(!ov||!ov.classList.contains("is-open"))return;
    var key=ev.key||"";
    if(key==="Escape"){
      ev.preventDefault();
      ev.stopPropagation();
      xpCloseFreeTv();
      return;
    }
    if(key==="ArrowLeft"||key==="ArrowRight"||key==="ArrowUp"||key==="ArrowDown"||key==="Enter"){
      ev.preventDefault();
      ev.stopPropagation();
      if(key==="Enter"){
        var focused=ee.focus;
        if(focused&&focused._activate)focused._activate();
        return;
      }
      var list=Array.prototype.slice.call(ov.querySelectorAll(".focusable")).filter(function(el){return el.offsetParent!==null});
      if(!list.length)return;
      var idx=list.indexOf(ee.focus);
      if(idx<0)idx=0;
      var next;
      if(key==="ArrowRight"||key==="ArrowDown")next=list[Math.min(list.length-1,idx+1)];
      else next=list[Math.max(0,idx-1)];
      if(next)kt(next);
    }
  };
  document.addEventListener("keydown",xpFreeTvKeyHandler,true);
}
function xpCloseFreeTv(){
  if(!xpFreeTvOverlay)return;
  xpFreeTvOverlay.classList.remove("is-open");
  if(xpFreeTvKeyHandler){
    document.removeEventListener("keydown",xpFreeTvKeyHandler,true);
    xpFreeTvKeyHandler=null;
  }
}
function xpFreeTvLoad(key){
  xpFreeTvSection=key||"moviessectionespanol";
  var ov=xpFreeTvOverlay;
  if(!ov)return;
  var body=ov._body,status=ov._status;
  Array.prototype.forEach.call(ov._tabEls,function(el){el.classList.toggle("is-active",el._tab.key===xpFreeTvSection)});
  function paint(data){
    while(body.firstChild)body.removeChild(body.firstChild);
    ((data&&data.rows)||[]).forEach(function(row){
      var wrap=a("div","ftv-row");
      wrap.appendChild(a("div","ftv-row-title",row.title||""));
      var strip=a("div","ftv-strip");
      (row.items||[]).forEach(function(it){
        var card=a("div","ftv-card focusable");
        var img=document.createElement("img");
        img.className="ftv-poster";
        img.loading="lazy";
        img.alt="";
        img.src=it.poster||it.wide||"";
        img.onerror=function(){this.style.display="none"};
        card.appendChild(img);
        card.appendChild(a("div","ftv-name",it.name||""));
        card.appendChild(a("div","ftv-meta",(it.year?it.year+" · ":"")+(it.type==="show"?"Serie":"Película")));
        card._activate=function(){xpOpenExternalUrl(it.url)};
        strip.appendChild(card);
      });
      wrap.appendChild(strip);
      body.appendChild(wrap);
    });
    status.textContent="";
    var firstCard=body.querySelector(".ftv-card")||ov.querySelector(".ftv-tab");
    if(firstCard)kt(firstCard);
  }
  var cached=xpFreeTvCache[xpFreeTvSection];
  if(cached&&Date.now()-cached.at<10*60*1000){paint(cached.data);return}
  status.textContent="Cargando FreeTV…";
  U("freetvCatalog",{section:xpFreeTvSection},function(err,res){
    if(err||!res){status.textContent="No se pudo cargar FreeTV: "+(err||"sin datos");return}
    xpFreeTvCache[xpFreeTvSection]={at:Date.now(),data:res};
    paint(res);
  });
}
/* ===== Seguridad: protección de enlaces + panel en Mi cuenta ===== */
var xpSecConfirmEl=null,xpSecConfirmKey=null;
var XP_SEC_BAD=["doubleclick","googlesyndication","adservice","propellerads","popads","onclickads","adnxs","criteo","taboola","outbrain","createlouisville"];
var XP_SEC_SHORT=["bit.ly","tinyurl.com","t.co","cutt.ly","is.gd","shorturl.at","goo.gl","rb.gy"];
var XP_SEC_TLD=[".zip",".mov",".top",".xyz",".click",".tk",".ml",".ga",".cf",".gq",".work",".support",".rest"];
function xpSecurityGuardEnabled(){try{return localStorage.getItem("xuper_security_guard")!=="0"}catch(e){return!0}}
function xpSecuritySetGuard(on){try{localStorage.setItem("xuper_security_guard",on?"1":"0")}catch(e){}}
function xpSecurityVerdict(url){
  var u=null;
  try{u=new URL(String(url))}catch(e){return{level:"block",host:"",reasons:["La dirección no es válida"]}}
  var host=String(u.hostname||"").toLowerCase(),reasons=[],level="ok";
  if(u.protocol!=="http:"&&u.protocol!=="https:")return{level:"block",host:host,reasons:["Solo se pueden abrir enlaces http o https"]};
  if(XP_SEC_BAD.some(function(b){return host===b||host.indexOf("."+b)>=0||host.indexOf(b+".")===0}))return{level:"block",host:host,reasons:["Dominio de publicidad o rastreo conocido"]};
  if(/^\d{1,3}(\.\d{1,3}){3}$/.test(host)){level="warn";reasons.push("Es una dirección IP directa, no un dominio")}
  if(host.indexOf("xn--")>=0){level="warn";reasons.push("El dominio usa caracteres internacionales; puede imitar otro")}
  if(XP_SEC_SHORT.indexOf(host)>=0){level="warn";reasons.push("Es un acortador: el destino real está oculto")}
  if(XP_SEC_TLD.some(function(t){return host.slice(-t.length)===t})){level="warn";reasons.push("Extensión de dominio usada en campañas maliciosas")}
  if(u.protocol==="http:"){level="warn";reasons.push("La conexión no está cifrada (HTTP)")}
  if(level==="ok"&&/(login|signin|verify|verificar|account|cuenta|update|actualizar|secure|seguro|password|clave)/i.test(host+u.pathname)){level="warn";reasons.push("El enlace pide iniciar sesión o verificar datos")}
  return{level:level,host:host,reasons:reasons};
}
function xpSecurityCloseConfirm(){
  if(xpSecConfirmKey){document.removeEventListener("keydown",xpSecConfirmKey,true);xpSecConfirmKey=null}
  if(xpSecConfirmEl){xpSecConfirmEl.parentNode&&xpSecConfirmEl.parentNode.removeChild(xpSecConfirmEl);xpSecConfirmEl=null}
}
function xpSecurityConfirm(url,verdict,onOpen){
  xpSecurityCloseConfirm();
  var ov=a("div","secwarn-overlay is-open");
  var box=a("div","secwarn-box");
  box.appendChild(a("div","secwarn-title","Enlace potencialmente peligroso"));
  box.appendChild(a("div","secwarn-host",verdict.host||url));
  box.appendChild(a("div","secwarn-url",String(url).slice(0,150)));
  var list=a("div","secwarn-list");
  (verdict.reasons.length?verdict.reasons:["Dominio no verificado"]).forEach(function(reason){list.appendChild(a("div","secwarn-reason","• "+reason))});
  box.appendChild(list);
  box.appendChild(a("div","secwarn-note","Al abrir el enlace saldrás de la app. Comprueba el dominio antes de continuar."));
  var row=a("div","secwarn-actions");
  var cancel=a("div","secwarn-btn secwarn-cancel focusable","Cancelar");
  var open=a("div","secwarn-btn secwarn-open focusable","Abrir de todos modos");
  cancel._activate=function(){xpSecurityCloseConfirm()};
  open._activate=function(){xpSecurityCloseConfirm();onOpen()};
  row.appendChild(cancel);
  row.appendChild(open);
  box.appendChild(row);
  ov.appendChild(box);
  (n("app")||document.body).appendChild(ov);
  xpSecConfirmEl=ov;
  xpSecConfirmKey=function(ev){
    var key=ev.key||"";
    if(key==="Escape"||key==="Backspace"){ev.preventDefault();ev.stopPropagation();xpSecurityCloseConfirm();return}
    if(/^(Arrow(Left|Right)|Enter)$/.test(key)){
      ev.preventDefault();ev.stopPropagation();
      if(key==="Enter"){var f=ee.focus;if(f&&f._activate)f._activate();return}
      var list2=[cancel,open],idx=list2.indexOf(ee.focus);
      if(idx<0)idx=0;
      kt(key==="ArrowRight"?list2[Math.min(1,idx+1)]:list2[Math.max(0,idx-1)]);
    }
  };
  document.addEventListener("keydown",xpSecConfirmKey,true);
  kt(cancel);
}
function xpOpenExternalRaw(target){
  if(window.xuperDesktopInfo&&window.xuperDesktopInfo.openExternalUrl){window.xuperDesktopInfo.openExternalUrl(target);Qa("Abriendo en el navegador…");return}
  window.open(target,"_blank");
}
function xpOpenExternalUrl(url){
  var target=String(url||"");
  if(!/^https?:\/\//i.test(target))return;
  var verdict=xpSecurityGuardEnabled()?xpSecurityVerdict(target):{level:"ok",host:"",reasons:[]};
  if(verdict.level==="block"){Qa("Enlace bloqueado: "+(verdict.reasons[0]||"dominio no confiable"));return}
  if(verdict.level==="warn"){xpSecurityConfirm(target,verdict,function(){xpOpenExternalRaw(target)});return}
  xpOpenExternalRaw(target);
}

/* ===== Panel de seguridad de «Mi cuenta» ===== */
var xpSecIpCard=null,xpSecGuardBtn=null,xpSecPhishStatus=null;
function xpSecIcon(kind){
  if(kind==="hack")return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3l10 4v8c0 7-4.5 11.5-10 14-5.5-2.5-10-7-10-14V7z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M11 16l3.5 3.5L21 12.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  if(kind==="ip")return '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M5 16h22M16 5c-4 3.5-4 18.5 0 22M16 5c4 3.5 4 18.5 0 22" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M6 6l20 20" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  if(kind==="mac")return '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="4" y="7" width="24" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M11 27h10M16 22v5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  if(kind==="malware")return '<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="17" rx="7" ry="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M9 12l-4-3M23 12l4-3M9 18H4M23 18h5M9 24l-4 3M23 24l4 3M16 8v18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  if(kind==="phish")return '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M20 4c4 0 7 3 7 7 0 6-6 9-11 13-4 3-6 5-9 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="24" cy="9" r="2.4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M4 26l6-6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  return '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M5 16h22M16 5c-4 3.5-4 18.5 0 22M16 5c4 3.5 4 18.5 0 22" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
}
function xpSecCard(kind,name,statusText,statusCls,desc){
  var card=a("div","account-sec-card");
  var top=a("div","asc-top");
  var icon=a("div","asc-icon");
  icon.innerHTML=xpSecIcon(kind);
  top.appendChild(icon);
  top.appendChild(a("div","asc-name",name));
  top.appendChild(a("span","asc-status "+statusCls,statusText));
  card.appendChild(top);
  card.appendChild(a("div","asc-desc",desc));
  return card;
}
function xpSecurityRefreshIp(){
  var card=xpSecIpCard;
  if(!card)return;
  var status=card.querySelector(".asc-status");
  if(!status)return;
  status.textContent="Comprobando…";
  status.className="asc-status warn";
  U("ping",{},function(err,res){
    if(err){status.textContent="Sin datos";status.className="asc-status warn";return}
    var proxy=res&&res.upstreamProxy;
    if(proxy&&(proxy.host||proxy.port)){status.textContent="Proxy activo";status.className="asc-status ok"}
    else{status.textContent="Sin proxy";status.className="asc-status warn"}
  },15000);
}
function xpSecuritySyncGuard(){
  var on=xpSecurityGuardEnabled();
  if(xpSecGuardBtn)xpSecGuardBtn.textContent="Filtro de enlaces: "+(on?"ACTIVO":"DESACTIVADO");
  if(xpSecPhishStatus){xpSecPhishStatus.textContent=on?"Activo":"Desactivado";xpSecPhishStatus.className="asc-status "+(on?"ok":"warn")}
}
function xpBuildSecuritySection(){
  var wrap=a("div","account-security");
  wrap.appendChild(a("div","account-sec-title","SEGURIDAD DEL SISTEMA"));
  wrap.appendChild(a("div","account-sec-sub","Protecciones activas en esta instalación de Xuper TV"));
  var grid=a("div","account-security-grid");
  grid.appendChild(xpSecCard("hack","Antihackeo","Activo","ok","Interfaz aislada (sandbox + contextIsolation), sin acceso a Node y con navegación externa bloqueada."));
  xpSecIpCard=xpSecCard("ip","Antirastreo de IP","Comprobando…","warn","Oculta tu IP en los streams mediante un proxy opcional (Ajustes de red o xuper-proxy.json).");
  grid.appendChild(xpSecIpCard);
  grid.appendChild(xpSecCard("mac","Antirastreo de MAC","No expuesta","ok","La app nunca lee ni envía tu dirección MAC; los sitios y listas no pueden verla."));
  grid.appendChild(xpSecCard("malware","Antimalware","Activo","ok","Bloqueo de dominios de publicidad, rastreo y enlaces de riesgo conocidos antes de abrirlos."));
  var phish=xpSecCard("phish","Antiphishing","Activo","ok","Aviso antes de abrir dominios sospechosos, IP directas, acortadores o imitaciones.");
  xpSecPhishStatus=phish.querySelector(".asc-status");
  grid.appendChild(phish);
  grid.appendChild(xpSecCard("unblock","Antibloqueo","DoH activo","ok","DNS seguro (DoH) para evitar la interceptación de tu operador."));
  wrap.appendChild(grid);
  var bar=a("div","account-sec-bar");
  xpSecGuardBtn=a("div","account-sec-btn focusable","");
  xpSecGuardBtn._activate=function(){xpSecuritySetGuard(!xpSecurityGuardEnabled());xpSecuritySyncGuard();Qa(xpSecurityGuardEnabled()?"Filtro de enlaces activado":"Filtro de enlaces desactivado")};
  bar.appendChild(xpSecGuardBtn);
  var testBtn=a("div","account-sec-btn focusable","Probar protección");testBtn._activate=function(){xpOpenExternalUrl("http://192.0.2.1/login/verify?account=demo")};bar.appendChild(testBtn);var review=a("div","account-sec-btn focusable","Revisar seguridad ahora");
  review._activate=function(){xpSecurityRefreshIp();Qa("Comprobando estado de seguridad…")};
  bar.appendChild(review);
  wrap.appendChild(bar);
  xpSecuritySyncGuard();
  xpSecurityRefreshIp();
  return wrap;
}


var xpIptvOverlay=null,xpIptvKeyHandler=null,xpIptvLists=null,xpIptvStats={},xpIptvCards={},xpIptvBusy=!1,xpIptvPending=null;
var XP_PROBE_CONC=12;
var xpIptvCheck=(function(){try{return localStorage.getItem("xuper_iptv_check")!=="0"}catch(e){return!0}})();
function xpIptvFmt(n){
  n=Number(n)||0;
  if(n>=1000000)return (n/1000000).toFixed(1).replace(".",",")+"M";
  if(n>=1000)return (n/1000).toFixed(n>=10000?0:1).replace(".",",")+"k";
  return String(n);
}
function xpIptvKind(list){
  if(list&&list.xtream)return "Xtream";
  if(list&&list.channels&&list.channels.length)return "Curada";
  if(/\.m3u8(?:$|\?)/i.test(String(list&&list.url||"")))return "HLS";
  return "M3U";
}
function xpIptvKey(list){return String(list&&(list.id||list.url||list.name)||"")}
function xpIptvIsFullList(list){return !!(list&&(list.full||String(list.id||"").indexOf("sotoflix_")===0))}
function xpIptvStat(key){
  if(!xpIptvStats[key])xpIptvStats[key]={state:"idle",checked:0,total:0,ok:0,dead:0,loaded:0};
  return xpIptvStats[key];
}
function xpIptvSetCheck(on){
  xpIptvCheck=!!on;
  try{localStorage.setItem("xuper_iptv_check",xpIptvCheck?"1":"0")}catch(e){}
  if(xpIptvOverlay&&xpIptvOverlay._toggle){
    xpIptvOverlay._toggle.textContent="Comprobar señal: "+(xpIptvCheck?"Sí":"No");
    xpIptvOverlay._toggle.classList.toggle("is-on",xpIptvCheck);
  }
}
function xpIptvStatus(txt){
  if(xpIptvOverlay&&xpIptvOverlay._status)xpIptvOverlay._status.textContent=txt||"";
}
function xpIptvPaintCard(card,key){
  if(!card)return;
  var st=xpIptvStat(key),el=card._statusEl,full=!!card._full;
  card.classList.remove("is-loading","is-probing","is-ok","is-dead");
  var txt=full?"Cargar lista completa en el menú de canales":"Cargar favoritos en el menú de canales";
  if(st.state==="loading"){txt=full?"Cargando lista completa…":"Cargando favoritos…";card.classList.add("is-loading")}
  else if(st.state==="probing"){txt="Comprobando "+st.checked+"/"+st.total+" · "+st.ok+" responden";card.classList.add("is-probing")}
  else if(st.state==="ready"){txt=xpIptvFmt(st.loaded)+(full?(st.loaded===1?" canal cargado":" canales cargados"):(st.loaded===1?" favorito cargado":" favoritos cargados"))+(st.dead?" · "+xpIptvFmt(st.dead)+" sin señal":"");card.classList.add(st.dead&&!st.loaded?"is-dead":"is-ok")}
  else if(st.state==="error"){txt=st.error||"La lista no respondió";card.classList.add("is-dead")}
  if(el)el.textContent=txt;
  if(card._barEl){
    card._barEl.style.display=st.state==="probing"?"block":"none";
    if(card._barFill)card._barFill.style.width=(st.total?Math.round(100*st.checked/st.total):0)+"%";
  }
}
function xpIptvPaintAll(){
  for(var k in xpIptvCards)if(xpIptvCards.hasOwnProperty(k))xpIptvPaintCard(xpIptvCards[k],k);
  if(xpIptvOverlay&&xpIptvOverlay._cancel)xpIptvOverlay._cancel.style.display=xpIptvPending?"inline-flex":"none";
}
function xpIptvRenderLists(){
  var ov=xpIptvOverlay;
  if(!ov)return;
  xpIptvLists=ua()||[];
  xpIptvCards={};
  var grid=ov._grid;
  while(grid.firstChild)grid.removeChild(grid.firstChild);
  var q=c(ov._search.value||"");
  var shown=0;
  for(var i=0;i<xpIptvLists.length;i++){
    var list=xpIptvLists[i];
    if(!list)continue;
    if(q&&c(String(list.name||"")+" "+String(list.url||"")) .indexOf(q)<0)continue;
    var key=xpIptvKey(list),kind=xpIptvKind(list);
    var card=a("div","iptvcat-card focusable");
    var head=a("div","iptvcat-card-head");
    head.appendChild(a("div","iptvcat-card-name",list.name||"Lista sin nombre"));
    head.appendChild(a("span","iptvcat-badge iptvcat-badge-"+kind.toLowerCase(),kind));
    card.appendChild(head);
    var detail=list.xtream?(String(list.xtream.server||"")+(list.xtream.port?":"+list.xtream.port:"")+(list.xtream.user?" · "+list.xtream.user:"")):(list.url||"Lista curada de canales");
    card.appendChild(a("div","iptvcat-card-url",detail));
    var meta=a("div","iptvcat-card-meta");
    var count=list.count||(list.channels&&list.channels.length)||0;
    if(count)meta.appendChild(a("span","iptvcat-card-count",xpIptvFmt(count)+" canales"));
    if(list.xtream)meta.appendChild(a("span","iptvcat-card-count","sin comprobación"));
    card.appendChild(meta);
    var bar=a("div","iptvcat-card-bar");
    bar.appendChild(a("div","iptvcat-card-bar-fill"));
    card.appendChild(bar);
    card._barEl=bar;
    card._barFill=bar.firstChild;
    card._full=xpIptvIsFullList(list);
    card._statusEl=a("div","iptvcat-card-status",card._full?"Cargar lista completa en el menú de canales":"Cargar favoritos en el menú de canales");
    card.appendChild(card._statusEl);
    card._activate=(function(l){return function(){xpIptvSelect(l)}})(list);
    xpIptvCards[key]=card;
    xpIptvPaintCard(card,key);
    grid.appendChild(card);
    shown++;
  }
  if(!shown)grid.appendChild(a("div","iptvcat-empty",q?"Ninguna lista coincide con la búsqueda.":"No hay listas instaladas. Añade una M3U o una cuenta Xtream en Addons."));
  xpIptvStatus(xpIptvFmt(xpIptvLists.length)+" listas instaladas"+(shown!==xpIptvLists.length?" · "+shown+" en pantalla":""));
}
function xpOpenIptvCatalog(){
  if(xpIptvOverlay){
    xpIptvOverlay.classList.add("is-open");
    xpIptvAttachKeys();
    xpIptvRenderLists();
    var f=xpIptvOverlay._grid&&xpIptvOverlay._grid.querySelector(".iptvcat-card");
    if(f)kt(f);
    return;
  }
  var ov=a("div","iptvcat-overlay is-open");
  xpIptvOverlay=ov;
  var shell=a("div","iptvcat-shell");
  var head=a("div","iptvcat-head");
  var brandWrap=a("div","iptvcat-brand-wrap");
  brandWrap.appendChild(a("div","iptvcat-brand","Catálogo IPTV"));
  brandWrap.appendChild(a("div","iptvcat-sub","Elige una lista: se cargan tus favoritos; las listas SotoFlix cargan todos sus canales"));
  head.appendChild(brandWrap);
  var status=a("div","iptvcat-status","");
  head.appendChild(status);
  var toggle=a("button","iptvcat-toggle focusable","Comprobar señal: "+(xpIptvCheck?"Sí":"No")+(xpIptvCheck?"":""));
  toggle.classList.toggle("is-on",xpIptvCheck);
  toggle._activate=function(){xpIptvSetCheck(!xpIptvCheck)};
  head.appendChild(toggle);
  var searchWrap=a("div","iptvcat-search-wrap");
  searchWrap.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="14" cy="14" r="8.5" fill="none" stroke="currentColor" stroke-width="2.8"/><path d="M20.5 20.5L28 28" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
  var search=document.createElement("input");
  search.type="search";
  search.className="iptvcat-search focusable";
  search.placeholder="Buscar lista…";
  searchWrap.appendChild(search);
  head.appendChild(searchWrap);
  var close=a("button","iptvcat-close focusable","×");
  close._activate=function(){xpIptvClose()};
  head.appendChild(close);
  shell.appendChild(head);
  var main=a("div","iptvcat-main");
  var grid=a("div","iptvcat-grid scrollable");
  main.appendChild(grid);
  shell.appendChild(main);
  var foot=a("div","iptvcat-foot");
  foot.appendChild(a("span","iptvcat-foot-text","Solo se cargan los canales favoritos marcados en Gestionar canales IPTV; las listas SotoFlix cargan la lista completa; luego se comprueba su señal."));
  var cancel=a("button","iptvcat-cancel focusable","Cargar ya sin comprobar");
  cancel.style.display="none";
  cancel._activate=function(){xpIptvCancelProbe()};
  foot.appendChild(cancel);
  shell.appendChild(foot);
  ov.appendChild(shell);
  (n("app")||document.body).appendChild(ov);
  ov._grid=grid;
  ov._status=status;
  ov._search=search;
  ov._toggle=toggle;
  ov._cancel=cancel;
  search.addEventListener("input",function(){xpIptvRenderLists()});
  ov.addEventListener("click",function(ev){if(ev.target===ov)xpIptvClose()});
  xpIptvAttachKeys();
  xpIptvRenderLists();
  var first=grid.querySelector(".iptvcat-card")||search;
  if(first)kt(first);
}
function xpIptvAttachKeys(){
  if(xpIptvKeyHandler||!xpIptvOverlay)return;
  xpIptvKeyHandler=function(ev){
    var ov=xpIptvOverlay;
    if(!ov||!ov.classList.contains("is-open"))return;
    var key=ev.key||"";
    if(key==="Escape"){ev.preventDefault();ev.stopPropagation();xpIptvClose();return}
    if(/^(Arrow(Left|Right|Up|Down)|Enter)$/.test(key)){
      var tag=(ev.target&&ev.target.tagName||"").toLowerCase();
      if(tag==="input"&&key!=="Enter")return;
      ev.preventDefault();ev.stopPropagation();
      if(key==="Enter"){
        var f=ee.focus;
        if(f&&f._activate)f._activate();
        else if(tag==="input")xpIptvRenderLists();
        return;
      }
      var list=Array.prototype.slice.call(ov.querySelectorAll(".focusable")).filter(function(el){return el.offsetParent!==null});
      if(!list.length)return;
      var idx=list.indexOf(ee.focus);
      if(idx<0)idx=0;
      var next;
      if(key==="ArrowRight"||key==="ArrowDown")next=list[Math.min(list.length-1,idx+1)];
      else next=list[Math.max(0,idx-1)];
      if(next)kt(next);
    }
  };
  document.addEventListener("keydown",xpIptvKeyHandler,true);
}
function xpIptvClose(){
  if(!xpIptvOverlay)return;
  xpIptvOverlay.classList.remove("is-open");
  if(xpIptvKeyHandler){document.removeEventListener("keydown",xpIptvKeyHandler,true);xpIptvKeyHandler=null}
}
function xpProbeUrl(url,cb){
  var finished=!1,url0=String(url||"");
  function fin(res){if(finished)return;finished=!0;cb(url0,res||{})}
  try{
    U("probeStream",{url:url0,timeout:8000},function(err,res){
      if(err)return fin({error:String(err||"error")});
      fin(res);
    },12000);
  }catch(err){fin({error:String(err||"error")})}
}
function xpProbeVerdict(res){
  return res&&res.ok?"ok":"dead";
}
function xpIptvSelect(list){
  if(!list||xpIptvBusy)return;
  var key=xpIptvKey(list),st=xpIptvStat(key),full=xpIptvIsFullList(list);
  xpIptvBusy=!0;
  st.state="loading";st.error="";st.checked=0;st.total=0;st.ok=0;st.dead=0;st.full=full;
  xpIptvPaintAll();
  xpIptvStatus((full?"Cargando ":"Cargando favoritos de ")+(list.name||"la lista")+"…");
  za([list],function(chs){
    chs=chs||[];
    if(!chs.length){
      xpIptvBusy=!1;
      st.state="error";st.error="La lista no devolvió canales (¿caída?)";
      xpIptvPaintAll();
      xpIptvStatus("Sin canales en "+(list.name||"la lista")+".");
      return;
    }
    var total=chs.length;
    if(!full){
      chs=xpFilterFavoriteChannels(chs);
      if(!chs.length){
        xpIptvBusy=!1;
        st.state="error";st.error="Sin canales favoritos en esta lista";
        xpIptvPaintAll();
        xpIptvStatus("Sin favoritos en "+(list.name||"la lista")+" ("+total+" canales) · Marca ★ en Gestionar canales IPTV");
        return;
      }
    }
    if(!xpIptvCheck||list.xtream)return xpIptvFinishLoad(list,chs,null);
    xpIptvProbe(list,chs,function(kept,probe){xpIptvFinishLoad(list,kept,probe)});
  });
}
function xpIptvProbe(list,chs,onDone){
  var key=xpIptvKey(list),st=xpIptvStat(key);
  var urls=[],seen={};
  for(var i=0;i<chs.length;i++){
    var u=String(chs[i]&&(chs[i].streamUrl||chs[i].url)||"");
    if(!/^https?:\/\//i.test(u)||seen[u])continue;
    seen[u]=!0;urls.push(u);
  }
  if(!urls.length)return onDone(chs,{ok:0,dead:0,total:0});
  st.state="probing";st.total=urls.length;st.checked=0;st.ok=0;st.dead=0;
  var token={cancelled:!1};
  xpIptvPending={token:token,list:list,chs:chs,onDone:onDone};
  xpIptvPaintAll();
  xpIptvStatus("Comprobando "+(list.name||"la lista")+": 0% (0/"+urls.length+")…");
  var results={},idx=0,active=0,done=0,serviceMissing=!1;
  function settle(url,verdict,error){
    if(token.cancelled)return;
    if(error&&/no existe|not exist|unknown|m[eé]todo|method/i.test(String(error)))serviceMissing=!0;
    results[url]=verdict;
    active--;done++;
    st.checked=done;
    if(verdict==="dead")st.dead++;else st.ok++;
    if(done%16===0||done===urls.length){
      xpIptvPaintAll();
      xpIptvStatus("Comprobando "+(list.name||"la lista")+": "+Math.round(100*done/urls.length)+"% ("+done+"/"+urls.length+") · "+st.ok+" responden");
    }
    if(serviceMissing){token.cancelled=!0;xpIptvPending=null;xpIptvFinishLoad(list,chs,null);return}
    if(done>=urls.length)return finish();
    pump();
  }
  function pump(){
    if(token.cancelled)return;
    while(active<XP_PROBE_CONC&&idx<urls.length){
      (function(url){
        active++;
        xpProbeUrl(url,function(u,res){settle(u,xpProbeVerdict(res),res&&res.error)});
      })(urls[idx++]);
    }
  }
  function finish(){
    if(token.cancelled)return;
    xpIptvPending=null;
    var kept=chs.filter(function(ch){
      var u=String(ch&&(ch.streamUrl||ch.url)||"");
      return !results[u]||results[u]!=="dead";
    });
    onDone(kept,{ok:st.ok,dead:st.dead,total:urls.length});
  }
  pump();
}
function xpIptvCancelProbe(){
  var p=xpIptvPending;
  if(!p)return;
  p.token.cancelled=!0;
  xpIptvPending=null;
  xpIptvFinishLoad(p.list,p.chs,null);
}
function xpIptvFinishLoad(list,chs,probe){
  var key=xpIptvKey(list),st=xpIptvStat(key),full=xpIptvIsFullList(list);
  xpIptvBusy=!1;xpIptvPending=null;
  if(probe&&probe.total&&!chs.length){
    st.state="error";st.error=(full?"Ningún canal respondió":"Ningún favorito respondió")+" ("+probe.total+" comprobados)";
    xpIptvPaintAll();
    xpIptvStatus((full?"Ningún canal de ":"Ningún favorito de ")+(list.name||"la lista")+" respondió. Prueba a cargarla sin comprobación.");
    return;
  }
  st.state="ready";st.loaded=chs.length;st.dead=probe?probe.dead:0;st.ok=probe?probe.ok:0;
  xpIptvPaintAll();
  try{
    ja(chs,function(){
      xpIptvClose();
      Qa((list.name||"Lista")+": "+chs.length+(full?(chs.length===1?" canal cargado":" canales cargados"):(chs.length===1?" favorito cargado":" favoritos cargados"))+(probe&&probe.dead?(probe.dead===1?" · 1 sin señal ocultado":" · "+probe.dead+" sin señal ocultados"):"")+" en el menú de canales");
    });
  }catch(err){
    st.state="error";st.error="Error al cargar: "+(err&&err.message||err);
    xpIptvPaintAll();
  }
}

var xpGuideOverlay=null,xpGuideKeyHandler=null;
function xpGuideClose(){
  if(!xpGuideOverlay)return;
  if(xpGuideKeyHandler){document.removeEventListener("keydown",xpGuideKeyHandler,true);xpGuideKeyHandler=null}
  xpGuideOverlay.classList.remove("is-open");
}
function xpGuideKey(ev){
  if(!xpGuideOverlay||!xpGuideOverlay.classList.contains("is-open"))return;
  var key=ev.key||"";
  if(key==="Escape"||key==="Backspace"){ev.preventDefault();ev.stopPropagation();xpGuideClose();return}
  if(/^(Arrow(Left|Right|Up|Down)|Enter)$/.test(key)){
    ev.preventDefault();ev.stopPropagation();
    if(key==="Enter"){var f=ee.focus;if(f&&f._activate)f._activate();return}
    var list=Array.prototype.slice.call(xpGuideOverlay.querySelectorAll(".focusable")).filter(function(el){return el.offsetParent!==null});
    if(!list.length)return;
    var idx=list.indexOf(ee.focus);
    if(idx<0)idx=0;
    var next=(key==="ArrowRight"||key==="ArrowDown")?list[Math.min(list.length-1,idx+1)]:list[Math.max(0,idx-1)];
    if(next)kt(next);
  }
}
function xpOpenListsGuide(){
  if(!xpGuideOverlay){
    var ov=a("div","listguide-overlay");
    xpGuideOverlay=ov;
    var shell=a("div","listguide-shell");
    var head=a("div","listguide-head");
    var brand=a("div","listguide-brand-wrap");
    brand.appendChild(a("div","listguide-brand","Guía de listas M3U / M3U8 / IPTV"));
    brand.appendChild(a("div","listguide-sub","Ejemplos de carga, conceptos básicos y glosario de términos"));
    head.appendChild(brand);
    var close=a("button","listguide-close focusable","×");
    close._activate=function(){xpGuideClose()};
    head.appendChild(close);
    shell.appendChild(head);
    var body=a("div","listguide-body scrollable");
    shell.appendChild(body);

    function section(title){
      var sec=a("div","lg-sec");
      sec.appendChild(a("div","lg-h2",title));
      body.appendChild(sec);
      return sec;
    }
    function para(sec,text){sec.appendChild(a("div","lg-p",text))}
    function code(sec,text){sec.appendChild(a("pre","lg-code",text))}
    function steps(sec,items){
      var ol=a("div","lg-steps");
      items.forEach(function(item,idx){
        var row=a("div","lg-step");
        row.appendChild(a("span","lg-step-num",String(idx+1)));
        row.appendChild(a("span","lg-step-text",item));
        ol.appendChild(row);
      });
      sec.appendChild(ol);
    }

    var s1=section("1 · ¿Qué es una lista M3U / M3U8?");
    para(s1,"Una lista M3U es un archivo de texto que enumera canales o contenidos. Cada canal lleva una línea de metadatos (#EXTINF) y debajo la URL del stream. La variante M3U8 es la misma lista codificada en UTF-8, la que usa HLS para TV en vivo.");
    code(s1,"#EXTM3U\n#EXTINF:-1 tvg-id=\"La1.es\" tvg-logo=\"https://ejemplo.com/logo.png\" group-title=\"España\",La 1\nhttps://ejemplo.com/canal/la1.m3u8\n#EXTINF:-1 group-title=\"Deportes\",DSports\nhttp://ejemplo.com/live/dsports.ts");
    para(s1,"#EXTM3U es la cabecera obligatoria. #EXTINF contiene atributos (tvg-id, tvg-logo, group-title) y, tras la última coma, el nombre visible. La línea siguiente es la URL que reproduce la app.");

    var s2=section("2 · Lista IPTV tipo Xtream Codes");
    para(s2,"Muchos proveedores IPTV entregan una misma lista por usuario y contraseña. Puedes cargarla como URL completa o con el formulario de la app (Servidor, Puerto, Usuario, Contraseña).");
    code(s2,"http://servidor:8080/get.php?username=USUARIO&password=CLAVE&type=m3u_plus&output=ts\nhttp://servidor:8080/player_api.php?username=USUARIO&password=CLAVE");
    para(s2,"get.php devuelve la lista completa (en vivo, películas y series). player_api.php entrega categorías y datos del contenido; la app la usa cuando el panel no ofrece get.php.");

    var s3=section("3 · Cómo cargar una lista en la app");
    steps(s3,[
      "Abre Opciones → Agregar y actualizaciones.",
      "Para M3U / M3U8: pega la URL en el campo y pulsa «Añadir a Addons».",
      "Para IPTV: escribe Servidor, Puerto, Usuario y Contraseña (opcional el país) y pulsa «Probar y añadir IPTV».",
      "Para listas públicas: pulsa «Buscar listas M3U / IPTV», filtra por país y selecciona una para instalarla.",
      "Los canales aparecen en En Vivo → Addons M3U (y en el catálogo IPTV)."
    ]);

    var s4=section("4 · Glosario de términos");
    var terms=[
      ["M3U","Archivo de texto con la lista de canales y sus URLs."],
      ["M3U8","Lista M3U en UTF-8; es el formato de las listas HLS."],
      ["HLS","Vídeo por HTTP dividido en segmentos (.ts) descritos por un archivo .m3u8."],
      ["TS / MPEG-TS","Contenedor habitual de la TV en vivo por IP."],
      ["IPTV","Televisión distribuida por internet en lugar de cable o antena."],
      ["Xtream Codes","Panel de IPTV que sirve en vivo, VOD y series con usuario y clave."],
      ["VOD","Contenido bajo demanda: películas y series, no en directo."],
      ["EPG","Guía electrónica de programación (qué se emite y a qué hora)."],
      ["Addon","Lista instalada dentro de la app (M3U, M3U8 o IPTV)."],
      ["User-Agent","Identificador del cliente que envía la app; algunos servidores lo exigen."],
      ["Geo-bloqueo","Restricción de un canal por país o red del espectador."],
      ["Token / sesión","Credencial temporal que el servidor entrega para autorizar la reproducción."]
    ];
    var grid=a("div","lg-terms");
    terms.forEach(function(pair){
      var card=a("div","lg-term");
      card.appendChild(a("div","lg-term-name",pair[0]));
      card.appendChild(a("div","lg-term-desc",pair[1]));
      grid.appendChild(card);
    });
    s4.appendChild(grid);

    ov.appendChild(shell);
    (n("app")||document.body).appendChild(ov);
    xpGuideKeyHandler=xpGuideKey;
    document.addEventListener("keydown",xpGuideKeyHandler,true);
  }
  xpGuideOverlay.classList.add("is-open");
  var first=xpGuideOverlay.querySelector(".focusable");
  if(first)kt(first);
}

/* ===== Revisión de listas M3U / M3U8 / IPTV ===== */
var xpListCheckEl=null,xpListCheckKey=null;
function xpListCheckClose(){
  if(!xpListCheckEl)return;
  if(xpListCheckKey){document.removeEventListener("keydown",xpListCheckKey,true);xpListCheckKey=null}
  xpListCheckEl.classList.remove("is-open");
}
function xpOpenListCheck(){
  if(!xpListCheckEl){
    var ov=a("div","listcheck-overlay");
    xpListCheckEl=ov;
    var shell=a("div","listcheck-shell");
    var head=a("div","listcheck-head");
    var brand=a("div","listcheck-brand-wrap");
    brand.appendChild(a("div","listcheck-brand","Revisión de listas"));
    brand.appendChild(a("div","listcheck-sub","Comprueba que tus listas M3U, M3U8 e IPTV respondan"));
    head.appendChild(brand);
    var close=a("button","listcheck-close focusable","×");
    close._activate=function(){xpListCheckClose()};
    head.appendChild(close);
    shell.appendChild(head);
    var body=a("div","listcheck-body scrollable");
    shell.appendChild(body);
    shell.appendChild(a("div","listcheck-foot","La comprobación canal por canal está en el Catálogo IPTV (interruptor «Comprobar señal»)."));
    ov.appendChild(shell);
    (n("app")||document.body).appendChild(ov);
    ov._body=body;
    xpListCheckKey=function(ev){
      if(!xpListCheckEl||!xpListCheckEl.classList.contains("is-open"))return;
      var key=ev.key||"";
      if(key==="Escape"){ev.preventDefault();ev.stopPropagation();xpListCheckClose();return}
      if(/^(Arrow(Left|Right|Up|Down)|Enter)$/.test(key)){
        ev.preventDefault();ev.stopPropagation();
        if(key==="Enter"){var f=ee.focus;if(f&&f._activate)f._activate();return}
        var list=Array.prototype.slice.call(ov.querySelectorAll(".focusable")).filter(function(el){return el.offsetParent!==null});
        if(!list.length)return;
        var idx=list.indexOf(ee.focus);
        if(idx<0)idx=0;
        var next=(key==="ArrowRight"||key==="ArrowDown")?list[Math.min(list.length-1,idx+1)]:list[Math.max(0,idx-1)];
        if(next)kt(next);
      }
    };
    document.addEventListener("keydown",xpListCheckKey,true);
  }
  xpListCheckEl.classList.add("is-open");
  var first=xpListCheckEl.querySelector(".focusable");
  if(first)kt(first);
  xpListCheckRun();
}
function xpListCheckRun(){
  var body=xpListCheckEl&&xpListCheckEl._body;
  if(!body)return;
  while(body.firstChild)body.removeChild(body.firstChild);
  var lists=ua()||[];
  if(!lists.length){body.appendChild(a("div","listcheck-empty","No hay listas instaladas."));return}
  var rows=[];
  lists.forEach(function(entry){
    var row=a("div","listcheck-row");
    var info=a("div","listcheck-info");
    info.appendChild(a("div","listcheck-name",entry.name||entry.id||"Lista"));
    var kind=entry.xtream?"IPTV / Xtream":(entry.channels&&entry.channels.length?"Curada":(/\.m3u8/i.test(entry.url||"")?"M3U8 / HLS":"M3U"));
    var target=String(entry.url||"");
    if(!target&&entry.xtream)target=String(entry.xtream.server||"")+(entry.xtream.port?":"+entry.xtream.port:"");
    var count=entry.channels&&entry.channels.length?" · "+entry.channels.length+" canales":"";
    info.appendChild(a("div","listcheck-kind",kind+count+" · "+(target||"lista local")));
    row.appendChild(info);
    var status=a("div","listcheck-status pending","En espera");
    row.appendChild(status);
    body.appendChild(row);
    rows.push({entry:entry,status:status,target:target});
  });
  var i=0;
  function next(){
    if(i>=rows.length)return;
    var item=rows[i++],status=item.status,target=item.target;
    if(!target){status.textContent="Lista curada local";status.className="listcheck-status ok";return next()}
    status.textContent="Comprobando…";
    status.className="listcheck-status checking";
    U("probeStream",{url:target,timeout:6000},function(err,res){
      if(err||!res||!res.ok){status.textContent="Sin respuesta";status.className="listcheck-status bad"}
      else{status.textContent="Responde · HTTP "+res.status;status.className="listcheck-status ok"}
      next();
    },12000);
  }
  next();
}

function bl(){if(qe){var e=qe.querySelector(".pc-categories");if(e){var t=ha&&ha.length?ha:[{id:76182,name:"Todos"},{id:76206,name:"Deportes"},{id:76205,name:"Cine y Series"},{id:76188,name:"Colombia"},{id:76191,name:"España"},{id:76197,name:"México"},{id:"addons",name:"Addons M3U",isAddon:!0}];ee.adultEnabled||(t=t.filter(function(e){return!(!e||!e.isAddon&&ce(e))}));if(!t.some(function(x){return x&&x.id==="pluto_tv"}))t=t.concat([xpPlutoCat]);if(!t.some(function(x){return x&&x.id==="plex_tv"}))t=t.concat([xpPlexCat]);for(var n="",i=0;i<t.length;i++)n+=t[i].id+"|";var o=ee.focus&&ee.focus._cat?ee.focus._cat:null;if(n!==vt){r(e);for(var l=[],s=0;s<t.length;s++){var c=t[s],d=a("button","pc-cat-pill focusable",c.name);d._cat=c,d._idx=s,d._activate=function(e){return function(){xpSourceActive=!1;xpTvSnapshot=null;xpSourceGen++;for(var _x=0;_x<et.length;_x++)et[_x].classList.remove("xp-source-tab");var t=J[ee.channel]?se(J[ee.channel]):"";Ua(e,function(){var e,a=0;if(t)for(e=0;e<J.length;e++)if(se(J[e])===t){a=e;break}ee.channel=Math.max(0,Math.min(J.length-1,a)),"player"===ee.screen?Ml(ee.channel):"home"===ee.screen&&$a(Aa)})}}(c),d._onMove=function(t){return function(a){if("left"===a)return t>0&&l[t-1]&&(kt(l[t-1]),xl(e,l[t-1])),!0;if("right"===a)return t<l.length-1&&l[t+1]?(kt(l[t+1]),xl(e,l[t+1])):kt(Oe),!0;if("up"===a)return!0;if("down"===a){var n=qe.querySelector(".pc-row-addon-promo");if(n)return kt(n),!0;if(J.length)return Ml(ee.channel),!0}return!1}}(s),e.appendChild(d),l.push(d)}e._pills=l,vt=n}for(var u=ga||t[0],p=e._pills||[],f=0;f<p.length;f++){var v=p[f];v._cat&&u&&v._cat.id===u.id?v.classList.add("is-selected"):v.classList.remove("is-selected")}if(o){for(var h=null,g=0;g<p.length;g++)if(p[g]._cat&&p[g]._cat.id===o.id){h=p[g];break}h&&(ee.focus!==h&&kt(h),xl(e,h))}}}}var Cl=null;function wl(e){if(Cl=e||ee.focus,st||(st=n("player-categories"),ct=n("pcat-grid"),dt=n("pcat-sub")),st&&ct){var t=n("screen-player");t&&t.classList.add("categories-open"),qe&&qe.classList.remove("is-active"),Pe&&(Pe.classList.remove("is-active"),Pe.style.display="none"),ee.categoryPickerOpen=!0,st.classList.add("is-active"),Xr();var i=n("pcat-close");i&&(i._activate=function(){Sl()},i._onMove=function(e){if("down"===e){var t=ct?ct.querySelector(".pcat-tile.focusable"):null;return!t||(kt(t),!0)}return!1});var _rc=function(){if(ct){var e=ha&&ha.length?ha:va.slice();ee.adultEnabled||(e=e.filter(function(e){return!(!e||!e.isAddon&&ce(e))}));if(!e.some(function(x){return x&&x.id==="pluto_tv"}))e=e.concat([xpPlutoCat]);if(!e.some(function(x){return x&&x.id==="plex_tv"}))e=e.concat([xpPlexCat]);r(ct),dt&&(dt.textContent=e.length?e.length+" categorías · selecciona para ver canales":"Cargando categorías…");for(var t=[],i=0;i<e.length;i++)(function(e,r){var i=a("div","pcat-tile focusable");i.appendChild(a("div","pcat-name",e.name)),ga&&ga.id===e.id&&i.classList.add("is-selected"),i._cat=e,i._activate=function(){var t=e;Sl(!0),Qa("Categoría: "+t.name),"player"===ee.screen&&Oe&&kt(Oe),Ua(t,function(){if(ee.channel=0,"player"===ee.screen)J&&J.length&&J[0]&&Hs(J[0],!0),js();else if("home"===ee.screen)if($a(Aa),tt[0]&&Ct(tt[0]))kt(tt[0]),Va(J[0]);else{var e=document.querySelector(".live-fast .f-cat");e&&Ct(e)&&kt(e)}})},i._onMove=function(e){if("left"===e&&r%4>0&&t[r-1])return kt(t[r-1]),!0;if("right"===e&&r%4<3&&t[r+1])return kt(t[r+1]),!0;if("up"===e){if(r-4>=0&&t[r-4])return kt(t[r-4]),!0;var a=n("pcat-close");return!a||!Ct(a)||(kt(a),!0)}return"down"===e&&(!(r+4<t.length&&t[r+4])||(kt(t[r+4]),!0))},ct.appendChild(i),t.push(i)})(e[i],i)}};_rc();if(!ma){U("liveCategories",{},function(er,rs){if(!er&&rs&&rs.categories&&rs.categories.length){var _a=[];for(var _n=0;_n<rs.categories.length;_n++){var _r=rs.categories[_n],_i=_r.name;"ChannelList"!==_i&&76182!==_r.id||(_i="Todos"),_a.push({id:_r.id,name:_i,code:_r.code,isAddon:!1})}for(var _k=0,_hasFa=!1;_k<_a.length;_k++)if(_a[_k]&&_a[_k].id===fa.id){_hasFa=!0;break}_hasFa||_a.push(fa),_a.push({id:"addons",name:"Addons M3U",isAddon:!0}),ha=_a,ma=!rs.fallback,ga||(ga=ha[0]),bl(),ee.categoryPickerOpen&&_rc()}})};var o=ct.querySelector(".pcat-tile.is-selected")||_t(ct);window.DialogManager?window.DialogManager.open("playerCategories",st,{returnFocus:Cl,initialFocus:o,fallbackFocus:function(){if("home"===ee.screen){var e=document.querySelector(".live-fast .f-cat")||document.querySelector(".live-fast .f-all");if(e&&Ct(e))return e;if(tt&&tt[0]&&Ct(tt[0]))return tt[0];if(et&&et[0]&&Ct(et[0]))return et[0]}else if("player"===ee.screen){var t=qe?qe.querySelector(".pc-btn-filter")||qe.querySelector(".pc-filter"):null;if(t&&Ct(t))return t;if(ot&&ot[ee.channel]&&Ct(ot[ee.channel]))return ot[ee.channel];if(Oe&&Ct(Oe))return Oe}return null},onClose:function(){var e=n("screen-player");e&&e.classList.remove("categories-open"),st&&st.classList.remove("is-active"),ee.categoryPickerOpen=!1,"player"===ee.screen&&qe&&(qe.classList.add("is-active"),ee.channelsOpen=!0)}}):o&&kt(o)}}function Sl(e){if(!window.DialogManager||!window.DialogManager.isOpen("playerCategories")||(window.DialogManager.close("playerCategories",!!e),e)){var t=n("screen-player");if(t&&t.classList.remove("categories-open"),st||(st=n("player-categories")),st&&st.classList.remove("is-active"),ee.categoryPickerOpen=!1,"player"===ee.screen&&qe&&(qe.classList.add("is-active"),ee.channelsOpen=!0),!e)if(Cl&&Ct(Cl))kt(Cl);else if("home"===ee.screen){var a=document.querySelector(".live-fast .f-cat")||document.querySelector(".live-fast .f-all");a&&Ct(a)?kt(a):tt[0]&&Ct(tt[0])?kt(tt[0]):et[0]&&kt(et[0])}else if("player"===ee.screen){var r=qe?qe.querySelector(".pc-btn-filter")||qe.querySelector(".pc-filter"):null;r&&Ct(r)?kt(r):ot&&ot[ee.channel]&&Ct(ot[ee.channel])?kt(ot[ee.channel]):Oe&&Ct(Oe)&&kt(Oe)}}}function xl(e,t){if(e&&t){var a=t.offsetLeft,n=t.offsetWidth,r=e.scrollLeft,i=e.clientWidth;a<r?St(e,Math.max(0,a-20),null,180):a+n>r+i&&St(e,a+n-i+20,null,180)}}function Ml(e){if(J.length){var t=Ka();if(!t.length)return;e=Math.max(0,Math.min(J.length-1,Number(e)||0)),t.indexOf(e)<0&&(e=t[0]),ot[e]||Ll(e),ot[e]&&kt(ot[e])}}function kl(e){if(window.DialogManager&&window.DialogManager.isOpen("liveFavoriteConfirm"))window.DialogManager.close("liveFavoriteConfirm");else{var t=ft;ft=null,t&&t.parentNode&&t.parentNode.removeChild(t),e&&Ct(e)&&kt(e)}}function _l(){if(Ne&&"none"!==Ne.style.display){var e=Ne.querySelector(".pc-recent-chip.focusable");if(e)return kt(e),!0}return J.length&&Ml(ee.channel),!0}function Ll(e){!function(){if(Ne){r(Ne);var e,t,n,i,o=ne&&ne.recentChannels||[],l=[],s={};for(e=0;e<o.length&&l.length<5;e++)if((i=o[e])&&!s[i]){for(n=-1,t=0;t<J.length;t++)if(se(J[t])===i){n=t;break}n<0||!ee.adultEnabled&&ce(J[n])||(s[i]=!0,l.push(n))}if(!l.length)return Ne.style.display="none",void(qe&&qe.classList.remove("has-recents"));Ne.style.display="",qe&&qe.classList.add("has-recents"),Ne.appendChild(a("div","pc-recent-label","Recientes"));var c=[];for(e=0;e<l.length;e++)c.push(function(e,t){var n=a("div","pc-recent-chip focusable"),r=a("div","rc-logo");return n._channel=e,J[e].logo&&(r.style.backgroundImage="url("+J[e].logo+")",r.style.backgroundSize="contain",r.style.backgroundRepeat="no-repeat",r.style.backgroundPosition="center"),n.appendChild(r),n.appendChild(a("div","rc-name",J[e].name||"")),n.classList.toggle("is-current",e===ee.channel),n._activate=function(){Ja(e,!0),kt(n)},n._onMove=function(a){if("left"===a)return t>0&&c[t-1]&&kt(c[t-1]),!0;if("right"===a)return t<c.length-1&&c[t+1]&&kt(c[t+1]),!0;if("up"===a){var n=qe&&qe.querySelector(".pc-btn-search");return n&&kt(n),!0}if("down"===a){var r=Ka(),i=r.indexOf(e)>=0?e:r[0];return void 0!==i&&Ml(i),!0}return!0},Ne.appendChild(n),n}(l[e],e))}}();var n=ee.focus,i=n&&void 0!==n._channel?n._channel:-1,o=n&&n.classList&&n.classList.contains("pc-channel-fav");if(qe){var l=qe.querySelector(".pc-list");if(l){if(r(l),ot={},ga&&ga.isAddon){var c=a("div","pc-row-addon-promo focusable"),d=a("div","promo-icon");d.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M6.8 6.8l2.8 2.8M22.4 22.4l2.8 2.8M25.2 6.8l-2.8 2.8M9.6 22.4l-2.8 2.8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',c.appendChild(d);var u=a("div","promo-info");u.appendChild(a("div","promo-text","Administrar Addons y Listas M3U")),u.appendChild(a("div","promo-sub","Instala listas recomendadas o agrega tu enlace")),c.appendChild(u),c._activate=function(){ln()},c._onMove=function(e){if("up"===e){var t=qe.querySelector(".pc-cat-pill.is-selected")||qe.querySelector(".pc-cat-pill");return t&&kt(t),!0}return"down"===e?(J.length&&Ml(0),!0):"right"===e&&(kt(Oe),!0)},l.appendChild(c)}var p=Ka();if(!p.length){var f=a("div","pc-empty-channels",Oa?"No hay canales que coincidan con la búsqueda":Aa?"Aún no tienes canales favoritos. Pulsa la estrella de un canal para agregarlo.":"No hay canales disponibles en esta categoría");return f.style.padding="30px",f.style.color="#888",f.style.fontSize="20px",void l.appendChild(f)}e=Number(e),isFinite(e)||(e=ee.channel),e=Math.max(0,Math.min(J.length-1,e||0));var v=p.indexOf(e);v<0&&(v=0);for(var h=Math.max(0,v-Math.floor(ht/2)),g=Math.min(p.length,h+ht),m=h=Math.max(0,g-ht);m<g;m++){var y=p[m],b=a("div","pc-row focusable");b._channel=y;var C=a("div","ic");J[y].logo&&(C.style.backgroundImage="url("+J[y].logo+")",C.style.backgroundSize="contain",C.style.backgroundRepeat="no-repeat",C.style.backgroundPosition="center");var w=a("div","num",s(J[y].index||y+1)),S=a("div","nm",J[y].name),x=a("div","epg",J[y].now||"En vivo"),M=a("button","pc-channel-fav focusable"+(ee.liveFavorites[se(J[y])]||J[y].fav?" is-favorite":""));M.innerHTML=t(!(!ee.liveFavorites[se(J[y])]&&!J[y].fav)),b.appendChild(C),b.appendChild(w),b.appendChild(S),b.appendChild(x),b.appendChild(M),y===ee.channel&&b.classList.add("is-current"),b._activate=function(e){return function(){if(Pa||!!Oa)return Oa="",Pa&&ml(),Ja(e,!0),void Ml(e);Ja(e,!0),kt(this)}}(y),b._onMove=function(e,t){return function(a){if("left"===a)return(n=qe.querySelector(".pc-btn-search"))&&kt(n),!0;if("right"===a)return kt(t),!0;if("up"===a){if(e>0)Ml(p[e-1]);else if(0===e){var n;if(n=qe.querySelector(".pc-row-addon-promo"))kt(n);else{var r=qe.querySelector(".pc-btn-all");r&&kt(r)}}return!0}return"down"===a&&(e<p.length-1&&Ml(p[e+1]),!0)}}(m,M),M._channel=y,M._activate=function(e,t){return function(){Na(e,null),(t=ot[e]&&ot[e].querySelector(".pc-channel-fav"))&&kt(t)}}(y,M),M._onMove=function(e,t){return function(a){if("left"===a)return kt(t),!0;if("right"===a)return kt(Oe),!0;if("up"===a||"down"===a){var n=p.indexOf(e),r="up"===a?n-1:n+1,i=r>=0&&r<p.length?ot[p[r]]:null,o=i&&i.querySelector(".pc-channel-fav");return i||r>=0&&r<p.length&&(Ll(p[r]),o=(i=ot[p[r]])&&i.querySelector(".pc-channel-fav")),o&&kt(o),!0}return!1}}(y,b),l.appendChild(b),ot[y]=b}"player"===ee.screen&&ee.channelsOpen&&i>=0&&!Ct(n)&&ot[i]&&kt(o&&ot[i].querySelector(".pc-channel-fav")||ot[i])}}}var Tl="",El="",Dl=0,Il="",Al=0,Ol=!1,Pl=null,ql=!1,Nl="",Fl="";function Rl(e,t,a){if(!/127\.0\.0\.1:8795\/s\//.test(String(e||"")))return e;var n=[];return t>0&&n.push("start="+Math.floor(t)),qs&&n.push("aac=1"),a&&n.push(a),n.length?e+(e.indexOf("?")>=0?"&":"?")+n.join("&"):e}function Bl(){if(!Fe)return-1;try{if("number"==typeof Fe.webkitDroppedFrameCount)return Fe.webkitDroppedFrameCount;if(Fe.getVideoPlaybackQuality){var e=Fe.getVideoPlaybackQuality();if(e&&"number"==typeof e.droppedVideoFrames)return e.droppedVideoFrames}}catch(e){}return-1}function Hl(e){return"string"==typeof e&&(-1!==e.indexOf(":8795/s/")||-1!==e.indexOf(":8795/t/"))}function Vl(){Pl&&(clearTimeout(Pl),Pl=null)}function Ul(){if(Fe){if(Ol&&Il&&"vod"===ee.playerMode){var e=Il,t=Math.max(0,Math.floor(Al+(Fe.currentTime||0)));Ol=!1;var a=xs>0?Date.now()-xs:0;if(xs=0,a>6e3||Fe.ended||Fe.readyState<2){var n=e+"?start="+t;return Ei&&(n+="&a="+Ei),rs("Reanudando vídeo…"),void ss(n)}if(!Fe.ended&&Fe.readyState>0){try{var r=Fe.play();r&&r.catch&&r.catch(function(){})}catch(e){}var i=Fe.currentTime||0,o=Date.now();return void setTimeout(function(){if(Fe&&Il===e&&"vod"===ee.playerMode&&!Fe.paused&&!Fe.ended&&!((Fe.currentTime||0)>i+.2||Fe.readyState>=3||Date.now()-o<1200)){var a=e+"?start="+t;Ei&&(a+="&a="+Ei),rs("Reanudando vídeo…"),ss(a)}},1800)}n=e+"?start="+t;return Ei&&(n+="&a="+Ei),rs("Reanudando vídeo…"),void ss(n)}try{var l=Fe.play();l&&l.catch&&l.catch(function(){})}catch(e){}}}var zl=0,jl=null,Wl=null;function Xl(){Wl&&(clearTimeout(Wl),Wl=null)}function $l(e){if(!Wl&&!ee.streamError){var t=Fe&&Fe.currentTime||0;Wl=setTimeout(function(){Wl=null,ee.streamError||!Fe||Fe.paused||Fe.readyState>=3||(Fe.currentTime||0)>t+.35||rs(e)},700)}}var Gl=!1,Jl=null;function Kl(){Gl=!1,Jl&&(clearTimeout(Jl),Jl=null)}function Ql(){if(jl=null,Fe&&zl){if(Il){Gl&&(Jl&&(clearTimeout(Jl),Jl=null),Gl=!1);var e=zl,t=Al+(Fe.currentTime||0),a=Math.max(0,t+zl);zl=0;var n=Fr(ee.playerItem&&ee.playerItem.duration||ee.playerEpisode&&ee.playerEpisode.duration||0);!n&&Fe&&isFinite(Fe.duration)&&Fe.duration>0&&(n=Fe.duration),n>0&&a>n-2&&(a=Math.max(0,n-2));var r=Math.floor(a),i=Il+"?start="+r;return Ei&&(i+="&a="+Ei),ss(i),rs("Buscando "+Nr(r)+"…"),Hr(r,Zl()),Vr(e>0?"forward":"backward"),Gl=!0,void(Jl=setTimeout(Kl,12e3))}var o=(Fe.currentTime||0)+zl;zl=0;var l=Fe.duration||0;o<0&&(o=0),l>0&&o>l-1&&(o=l-1);try{Fe.currentTime=o}catch(t){}}else zl=0}function Ur(e){if(Fe){if(Il&&"vod"===ee.playerMode)rs("Buscando "+Nr(Math.max(0,Math.min(Zl()||86400,Yl()+e)))+"…"),Wr();zl+=e,jl&&clearTimeout(jl),jl=setTimeout(Ql,800),Vr(e>0?"forward":"backward"),setTimeout(function(){Vr("none")},600)}}function Yl(){return Fe?Il?Al+(Fe.currentTime||0):Fe.currentTime||0:0}function Zl(){var e=ee.playerEpisode&&ee.playerEpisode.duration&&Fr(ee.playerEpisode.duration)||ee.playerItem&&ee.playerItem.duration&&Fr(ee.playerItem.duration)||0;if(!e&&window.__xuperStreamDuration>0&&(e=Fr(window.__xuperStreamDuration)),!e&&Gi&&Gi.length){var g=Gi[Gi.length-1];g&&g.end>0&&(e=Math.round(g.end+60))}if(Il){if(e>0)return e;var fb=_(ee.playerItem)?2700:6300,cur=Yl();return cur>fb?Math.round(1.15*cur):fb}var t=Fe&&isFinite(Fe.duration)&&Fe.duration>0?Fe.duration:0;return e||t||0}function es(e){if(gt){var t=mt,a=Yl();gt=!1,$e&&$e.classList.remove("is-scrubbing"),e&&Math.abs(t-a)>=1&&Ur(t-a),Hr(e?t:Yl(),Zl()),kt(Oe),jr()}}function ts(){var e=Zl();$e&&e?(mt=Math.max(0,Math.min(e-1,Yl())),gt=!0,$e.classList.add("is-scrubbing"),Wr(),ee.infoTimer&&(clearTimeout(ee.infoTimer),ee.infoTimer=null),Hr(mt,e),kt($e)):Wr()}function as(e){var t=Zl();if(gt&&t){var a=Math.max(60,Math.min(300,Math.round(.05*t)));Hr(mt=Math.max(0,Math.min(t-1,mt+e*a)),t)}}function ns(e,nxt){Vl(),"vod"===ee.playerMode&&Fe&&ji(Il?Al+(Fe.currentTime||0):Fe.currentTime||0,Fe&&isFinite(Fe.duration)&&Fe.duration>0?Fe.duration:Fr(ee.playerEpisode&&ee.playerEpisode.duration||ee.playerItem&&ee.playerItem.duration||0),!0),ee.streamError="",Fs(),Xl(),rs(""),Vr("none"),Br(),jl&&(clearTimeout(jl),jl=null,zl=0),Kl(),Ol=!1,Il="",Al=0,Dl++;var t=Tl;if(!t&&El&&-1!==El.indexOf("127.0.0.1")){var a=/^(http:\/\/127\.0\.0\.1:\d+)/.exec(El);a&&(t=a[1])}var _abTok="",_abm=/\/media\/([a-f0-9]{24})\//.exec(El||"");_abm&&(_abTok=_abm[1]);var _nTok="",_nm=/\/media\/([a-f0-9]{24})\//.exec(nxt||"");_nm&&(_nTok=_nm[1]);if(!e){if(_abTok){if(_abTok!==_nTok){if(t)try{var r=new XMLHttpRequest;r.open("GET",t+"/media/abort?token="+_abTok,!0),r.send()}catch(t){}try{U("abortMedia",{token:_abTok},function(){})}catch(t){}}}else if(!_nTok){if(t)try{var r=new XMLHttpRequest;r.open("GET",t+"/media/abort",!0),r.send()}catch(t){}try{U("abortMedia",{},function(){})}catch(t){}}}if(El="",Tl="",Fe){Fe.onerror=null,Fe.onwaiting=null,Fe.onstalled=null,Fe.onloadeddata=null,Fe.oncanplay=null,Fe.onloadedmetadata=null,Fe.ondurationchange=null,Fe.onplaying=null,Fe.onended=null,Fe.ontimeupdate=null,Fe.onpause=null,Fe.onplay=null;try{Fe.pause()}catch(t){}try{Fe.currentTime=0}catch(t){}Fe.removeAttribute("src");try{Fe.src="",Fe.load()}catch(t){}for(;Fe.firstChild;)Fe.removeChild(Fe.firstChild);Fe.classList.remove("is-active"),Re&&(Re.style.display="block"),is&&(clearTimeout(is),is=null),Ve||(Ve=n("player-mode-hint")),Ve&&(Ve.classList.remove("is-active"),Ve.textContent="")}}function rs(e){Be||(Be=n("player-status")),Be&&(e?(Be.textContent=e,Be.classList.add("is-active")):(Fe&&!Fe.paused&&Fe.readyState>=2&&Number(Fe.videoWidth)===0&&Number(Fe.webkitAudioDecodedByteCount||0)>0&&(Fe.currentTime||0)>0&&Be.textContent&&Be.textContent.indexOf("solo emite audio")>=0)||(Be.textContent="",Be.classList.remove("is-active")))}var is=null,os="";function ls(){if("vod"===ee.playerMode&&("smooth"===ee.streamMode||"relay"===ee.streamMode)&&"player"===ee.screen&&(Ve||(Ve=n("player-mode-hint")),Ve)){var e=String(ee.playerItem&&ee.playerItem.id||"")+"|"+String(ee.playerEpisode&&ee.playerEpisode.id||"");"|"!==e&&e===os||(os=e,Ve.textContent="",Ve.appendChild(a("span","pmh-title","Modo Fluido activado")),Ve.appendChild(a("span","pmh-sub","Úsalo cuando las películas van trabadas o se cortan. Si tu TV las reproduce bien en Normal, déjalo en Normal para ver mejor imagen.")),Ve.classList.add("is-active"),is&&clearTimeout(is),is=setTimeout(function(){is=null,Ve&&Ve.classList.remove("is-active")},9e3))}}function ss(e,t){if(Fe&&e){var a=!!(t=t||{}).nativeHls;try{var n=window.__xuperTiming||(window.__xuperTiming={});n.playT0=Date.now(),n.firstFrameMs=-1}catch(e){}ns(!!Hl(e),e),Ol=!1,El=e,"live"===ee.playerMode&&Rs();var r=/^(http:\/\/127\.0\.0\.1:\d+)/.exec(e);if(r&&(Tl=r[1]),Hl(e)){Il=e.split("?")[0];var i=/[?&]start=(\d+)/.exec(e);Al=i?parseInt(i[1],10):0,function(e){var t=String(ee.playerItem&&ee.playerItem.id||"")+"|"+String(ee.playerEpisode&&ee.playerEpisode.id||"");t!==Nl&&(Nl=t,ql=!1),Vl(),Hl(e)&&!ql&&(Pl=setTimeout(function(){Pl=null,!Fe||Fe.readyState>=2||(console.warn("[relay] Watchdog: Modo Fluido no arrancó en 15 s, volviendo a Modo Normal..."),ql=!0,ee.streamMode="normal",so(ee.playerItem,!1),co=go(ee.playerItem)||uo(ee.playerItem)||co,rs("Modo Fluido no respondió, usando Modo Normal…"),vl())},15e3))}(e)}else Il="",Al=0,Vl();rs("Conectando con el vídeo…"),ee.streamError="";try{Fe.preload="auto"}catch(e){}var o=ee.playerItem&&ee.playerItem.streamMime||"",l=-1!==e.indexOf(".m3u8")||-1!==o.indexOf("mpegurl")||!(!ee.playerItem||!ee.playerItem.isHls),s=l?"application/vnd.apple.mpegurl":-1!==e.indexOf(".mp4")||-1!==o.indexOf("mp4")?"video/mp4":"video/mp2t";Fe.onerror=function(){Uo(),Kl(),Ns("err");var t=Fe.error&&Fe.error.code;if(2!==t&&3!==t||"live"!==ee.playerMode||!function(e){if("live"!==ee.playerMode||"player"!==ee.screen)return!1;if(Date.now()<ks)return!1;if(Ms>=2)return!1;Ms++,ks=Date.now()+4e3,ms=0,ee.streamError="",Ns("recover"+(e||"")),rs("Reconectando señal…"),Fs();try{Fe&&Fe.pause()}catch(e){}return vs&&(clearTimeout(vs),vs=null),setTimeout(function(){"live"===ee.playerMode&&"player"===ee.screen&&Hs(__xLiveNow||J[ee.channel],!0,!0)},600),!0}(t)){if(4===t&&"live"===ee.playerMode&&l&&!a){var n=fs;return rs("Reintentando señal con compatibilidad webOS…"),void setTimeout(function(){"live"===ee.playerMode&&fs===n&&ss(e,{nativeHls:!0})},0)}if(2===t&&"vod"===ee.playerMode&&ee.playerItem){var r=(go(ee.playerItem)||uo(ee.playerItem)||"")+"|"+String(ee.playerEpisode&&ee.playerEpisode.id||"");if(r!==Os&&(Os=r,Ps=0),Ps<1)return Ps++,console.warn("[xuper-vod] error 2 de red; reabriendo la misma fuente"),rs("Reconectando vídeo…"),void setTimeout(function(){"vod"===ee.playerMode&&ee.playerItem&&vl()},0)}if(t&&"vod"===ee.playerMode&&("smooth"===ee.streamMode||"relay"===ee.streamMode)&&ee.playerItem){var i=ee.playerItem,o=(go(i)||uo(i)||"")+"|"+String(ee.playerEpisode&&ee.playerEpisode.id||"");if(Fl!==o)return Fl=o,co=go(i)||uo(i)||co,ee.streamMode="normal",so(i,!1),Vl(),rs("Modo Fluido no pudo abrir el vídeo; volviendo a Modo Normal…"),void setTimeout(function(){"vod"===ee.playerMode&&ee.playerItem===i&&"normal"===ee.streamMode&&vl()},0)}if(4===t&&"vod"===ee.playerMode&&"normal"===ee.streamMode&&Ii&&Date.now()<Ii)return Ii=0,ee.streamError="No fue posible cambiar el idioma en reproducción Normal",void rs(ee.streamError);if(!((2===t||3===t||4===t||6===t)&&"vod"===ee.playerMode&&"normal"===ee.streamMode&&ee.playerItem&&ll<1&&fl())){if((2===t||4===t||6===t)&&"vod"===ee.playerMode&&"normal"===ee.streamMode&&ee.playerItem){var s=ee.playerItem,c=go(s)||uo(s);if(co!==c)return co=c,ee.streamMode="smooth",rs("Reintentando película en modo compatible…"),void setTimeout(function(){"vod"===ee.playerMode&&ee.playerItem===s&&"smooth"===ee.streamMode&&vl()},0)}(2===t||3===t||4===t||6===t)&&"vod"===ee.playerMode&&ee.playerItem&&fl()||(ee.streamError="No se pudo abrir el stream (código "+(t||"error")+")",Fe.classList.remove("is-active"),Re&&(Re.style.display="block"),rs(ee.streamError))}}},Fe.onloadeddata=function(){Uo(),v(),ls()},Fe.oncanplay=function(){Kl(),Uo(),v()},Fe.onloadedmetadata=function(){if(Uo(),v(),"vod"===ee.playerMode&&"normal"===ee.streamMode){var e=Co(ee.playerItem&&ee.playerItem.streamAudioInfo);tl(e)&&(Ei=e)}if("vod"===ee.playerMode&&!Il&&Number(ee.resumePosition)>3){var t=Math.floor(Number(ee.resumePosition)||0);ee.resumePosition=0;try{Fe.currentTime=t,rs("Reanudando desde "+Nr(t)+"…")}catch(e){}}"vod"===ee.playerMode&&Hr(Il?Al:Fe.currentTime||0,Zl())},Fe.ondurationchange=function(){"vod"===ee.playerMode&&Hr(Il?Al+(Fe.currentTime||0):Fe.currentTime||0,Zl())},Fe.onplaying=function(){Ss=!1;try{var e=window.__xuperTiming;e&&e.playT0&&!(e.firstFrameMs>=0)&&(e.firstFrameMs=Date.now()-e.playT0)}catch(e){}Fs(),"live"===ee.playerMode&&Ns("play"),"live"===ee.playerMode&&(Rs(),ys=Number(Fe.currentTime)||0),Vl(),Uo(),v(),"live"===ee.playerMode&&Bs(2e4)},Fe.onended=function(){"vod"===ee.playerMode&&jo()},Fe.ontimeupdate=function(){if("live"===ee.playerMode&&((a=Number(Fe.currentTime)||0)>ys+.25&&(ys=a,bs||(bs=Date.now()),Date.now()-bs>=3e4&&(ms||Ms)&&(ms=0,Ms=0,ks=0))),!ee.streamError&&(Fe.currentTime>0||Fe.readyState>=2)&&("live"===ee.playerMode?(hs||Bs(2e4),v()):(Fs(),Uo(),v())),"vod"===ee.playerMode){var e=Il?Al+(Fe.currentTime||0):Fe.currentTime||0,t=Zl();Hr(e,t),ao(e),ji(e,t)}var a},Fe.onpause=function(){if(xs=Date.now(),"vod"===ee.playerMode&&ji(Il?Al+(Fe.currentTime||0):Fe.currentTime||0,Zl(),!0),"vod"!==ee.playerMode||Ss||window.__xuperUserPaused||"player"!==ee.screen||ee.streamError)Br(),Vr("pause"),Il&&(Ol=!0);else{$l("Cargando buffer…");try{var e=Fe.play();e&&e.catch&&e.catch(function(){setTimeout(function(){if(Fe&&Fe.paused&&!Ss&&"vod"===ee.playerMode){var e=Fe.play();e&&e.catch&&e.catch(function(){})}},250)})}catch(e){}}},Fe.onplay=function(){Ss=!1,window.__xuperUserPaused=!1,"vod"===ee.playerMode&&(Vr("none"),Br(),Rr=setInterval(function(){if("player"===ee.screen&&"vod"===ee.playerMode&&Fe&&!Fe.paused){var e=Il?Al+(Fe.currentTime||0):Fe.currentTime||0,t=Zl();if(Hr(e,t),ao(e),ji(e,t),"player"===ee.screen&&"vod"===ee.playerMode&&"normal"===ee.streamMode&&Fe&&!Fe.paused&&(Fe.currentTime||0)>=3.5&&0===Fe.videoWidth&&ee.playerItem){var a=(go(ee.playerItem)||uo(ee.playerItem))+"|no_video";if(co!==a)return co=a,ee.streamMode="smooth",Vl(),rs("Optimizando imagen con Modo Fluido…"),void setTimeout(function(){"vod"===ee.playerMode&&"smooth"===ee.streamMode&&vl()},0)}if("player"===ee.screen&&"vod"===ee.playerMode&&("smooth"===ee.streamMode||"relay"===ee.streamMode)&&Il&&Fe&&!Fe.paused&&(Fe.currentTime||0)>=3.5&&0===Fe.videoWidth&&ee.playerItem){var n=(go(ee.playerItem)||uo(ee.playerItem))+"|smooth_no_video";if(co!==n){co=n;var r=Math.max(0,Math.floor(Al+(Fe.currentTime||0)));return console.log("[xuper-smooth] audio sin video en Modo Fluido, reiniciando en "+r),rs("Sincronizando imagen…"),void ss(Il+"?start="+r)}}if("player"===ee.screen&&"vod"===ee.playerMode&&Fe&&!Fe.paused&&!ee.streamError){var i=(go(ee.playerItem)||uo(ee.playerItem)||"")+"|"+String(ee.playerEpisode&&ee.playerEpisode.id||"");i!==Ts&&(Ts=i,Es=-1,Ds=0,Is=0,As=0,qs=!1);var o=Bl(),l=Date.now();if(o>=0)if(Es<0||o<Es)Es=o,Ds=l;else if(l-Ds>=8e3){var s=o-Es;if(Es=o,Ds=l,s>=45&&(Fe.currentTime||0)>20&&l>As&&Is<2)return Is++,As=l+6e4,Is>=2&&"smooth"===ee.streamMode&&(qs=!0),console.warn("[xuper-vod] tirones: "+s+" cuadros descartados en 8 s; reabriendo en la posición actual"+(qs?" (audio recodificado)":"")),rs("Recuperando fluidez…"),void vl()}}if("player"===ee.screen&&"vod"===ee.playerMode&&!ee.episodeSwitchTimer&&Fe&&!Fe.paused){var c=isFinite(Fe.duration)&&Fe.duration>0,d=Zl();if(!c&&d>60)if((Il?Al+(Fe.currentTime||0):Fe.currentTime||0)>=d-1.5)return console.log("[xuper-vod] fin de capítulo sin 'ended'; avanzando"),void jo()}}},500))},Fe.onwaiting=function(){$l("Cargando vídeo…")},Fe.onstalled=function(){$l("Conectando…")};try{(Fe.currentSrc||Fe.getAttribute("src"))&&(Fe.pause(),Fe.removeAttribute("src"),Fe.load())}catch(e){}for(var c="live"===ee.playerMode?{mediaTransportType:l?"HLS":"URI"}:{mediaTransportType:l?"HLS":"URI",option:{transmission:{playTime:{start:0}}}},d=encodeURI(JSON.stringify(c)),u=a?s:s+";mediaOption="+d;Fe.firstChild;)Fe.removeChild(Fe.firstChild);if(Fe.removeAttribute("src"),a)try{Fe.mediaOption=null}catch(e){}else try{Fe.mediaOption=c}catch(e){}var p=document.createElement("source");if(p.setAttribute("src",e),p.setAttribute("type",u),l)try{Fe.load()}catch(e){}if(Fe.appendChild(p),!l)try{Fe.src=e}catch(e){}"vod"===ee.playerMode&&function(){try{Fe.currentTime=0}catch(e){}}(),Fe.classList.add("is-active"),Re&&(Re.style.display="none");try{Fe.load();var f=Fe.play();f&&f.catch&&f.catch(function(err){if(err&&"AbortError"===err.name)return;if(!Fe.error){var retryPlay=function(){Fe.removeEventListener("canplay",retryPlay);try{var p2=Fe.play();p2&&p2.catch&&p2.catch(function(){})}catch(_){}};Fe.addEventListener("canplay",retryPlay)}})}catch(e){}}function v(){Xl(),rs(""),Uo()}}function cs(e,t){var a=Dl;function n(){if((!ee.resumePosition||ee.resumePosition<=3)&&e)for(var n=_(e),r=ee.playerEpisode&&String(ee.playerEpisode.id),i=ne&&ne.history||[],o=0;o<i.length;o++)if(String(i[o].id)===String(e.id)){if(n&&r&&i[o].episodeId&&String(i[o].episodeId)!==r)break;var l=Math.floor(Number(i[o].position)||0),s=Math.floor(Number(i[o].duration)||0);s>60&&l>=s-25&&(l=0),l>3&&(ee.resumePosition=l);break}var c={contentId:e.id,title:e.title||e.name||""},d=Date.now();if(c.playbackMode=ee.streamMode,c.forceRelay="smooth"===ee.streamMode||"relay"===ee.streamMode,c.player=ee.streamPlayer||0,c.codec=ee.streamCodec||"",c.forceRelay){var u=(dl(),"mp4");c.container=u}c.trackIndex=ee.trackIndex||0;var p=pl(),f=ee.playback&&ee.playback.quality||"auto",v=dl(),h=/^\d{2}(UB|UF|UG|LF)/i.test(String(cl().modelName||""));(v>0&&v<3||h)&&"auto"===f&&(p=!1),"1080"!==f&&"720"!==f||(p=!1),c.quality=f,c.hevc=ul(),c.uhd=p;var g=ee.playerEpisode,m=g&&g.id||e&&e.id||"",y=Ji[m]||Ji[go(e)],b=y&&y.audio||g&&g.streamAudioInfo||e.streamAudioInfo||"";if(Ei=Co(b),c.audioTrack=Ei||0,c.audioPreference=ee.audioPreferenceCode||"",c.title=e&&(e.title||e.name)||"",_(e)){var C=ee.playerEpisode,w=e.seasonId||e.id;if(C&&C.id)c.contentId=C.id,c.seriesContentId=w,c.episodeNumber=Number(C.number||C.seriesNumber)||1;else{if(!e.episodes||!e.episodes.length)return t("");ee.playerEpisode=e.episodes[0],c.contentId=e.episodes[0].id,c.seriesContentId=w,c.episodeNumber=Number(e.episodes[0].number||e.episodes[0].seriesNumber)||1}}var S=function(n,r){if(a===Dl){try{(window.__xuperTiming||(window.__xuperTiming={})).resolveMs=Date.now()-d}catch(e){}if((n||!r||!1===r.returnValue)&&c.forceRelay&&!c._retryNormal)return c._retryNormal=!0,c.forceRelay=!1,c.playbackMode="normal",rs("Modo Fluido no respondió, usando Modo Normal…"),void U("resolve",c,S);if(n||!r||!1===r.returnValue)return ee.streamError="No se pudo resolver el título"+(n?": "+n:""),rs(ee.streamError),t("");if(V("vod",r),e.streamMime=r.mime||"",e.streamCodec=r.codec||"",r.duration>0?(e.duration=r.duration,ee.playerEpisode&&(ee.playerEpisode.duration=r.duration)):e.duration=e.duration||0,e.subtitles=r.subtitles||[],e.streamAudioInfo=r.audio||e.streamAudioInfo||"",ee.playerEpisode&&(ee.playerEpisode.streamAudioInfo=r.audio||""),e.isHls=!!r.isHls,r.audio&&(Ei=Co(r.audio)),"vod"===ee.playerMode&&"smooth"===ee.streamMode&&function(){try{var e=dl(),t=/^\d{2}(UB|UF|UG|LF)/i.test(String(cl().modelName||""));return e>0&&e<3||t}catch(e){return!1}}()&&!Object.prototype.hasOwnProperty.call(io,uo(e))&&/h264|avc/i.test(String(r.codec||r.mime||""))&&!/hevc|265/i.test(String(r.codec||r.mime||""))){var i=r.selectedTrack&&Number(r.selectedTrack.height);if(i>0&&i<=720)return console.log("[xuper-vod] legacy + H.264 "+i+"p: usando Modo Normal"),lo(e,!1),Vl(),rs("Usando Modo Normal para este título…"),void cs(e,t)}var o={audio:r.audio||e.streamAudioInfo,subtitles:e.subtitles,tracks:r.availableTracks||[],selected:r.selectedTrack||{},duration:r.duration||0};(function(e,t){if(e&&(Ji[e]=t,Ki.push(e),Ki.length>150)){var a=Ki.shift();a&&a!==e&&delete Ji[a]}})(go(e),o),So(o);try{window.__xuperStreamInfo={selectedTrack:r.selectedTrack||{},availableTracks:r.availableTracks||[]},window.__xuperStreamDuration=Number(r.duration)||0}catch(e){}var l=r.proxyPath||r.url||"",s=Math.floor(Number(ee.resumePosition)||0);if(/127\.0\.0\.1:8795\/s\//.test(l))l=Rl(l,s>3?s:0),s>3&&(rs("Reanudando desde "+Nr(s)+"…"),ee.resumePosition=0);t(l)}};U(c.forceRelay?"resolveSmooth":"resolve",c,S)}if(_(e)&&!ee.playerEpisode&&(!e.episodes||!e.episodes.length)&&!e._detailsLoaded)return rs("Cargando capítulos…"),void G(e,function(){a===Dl&&n()});n()}function ds(e,t){if(Fe){Ss=!1,t&&(ee.playerEpisode=t,ee.playerSeasonIndex=ee.detailSeason||0),e&&(ee.playerItem=e);var a=e||ee.playerItem;if(a&&po(a),ns(),a){var n=t||ee.playerEpisode,r=n&&n.id||a&&a.id||"",i=r?Ji[r]:null,o=i&&i.audio||n&&n.streamAudioInfo||"";if(a._portal&&!Di&&!o){var l=!1,s=Dl,c=function(){if(!l&&s===Dl){l=!0;var e=t&&(t.number||t.seriesNumber)||"";rs(e?"Cargando capítulo "+e+"…":"Cargando capítulo…"),cs(a,function(e){e?ss(e):ee.streamError||rs("Sin fuente de reproducción")})}};return setTimeout(c,2500),void mo(a,function(e){c()})}if(a._portal||/^(?:mz_|cv_)/.test(String(a.id||""))||/^(?:mz_|cv_)/.test(r)){var d=t&&(t.number||t.seriesNumber)||"";return rs(d?"Cargando capítulo "+d+"…":"Cargando capítulo…"),void cs(a,function(e){e?ss(e):ee.streamError||rs("Sin fuente de reproducción")})}if(a.streamUrl)return void ss(a.streamUrl);if(!a.external&&a.id){var d=t&&(t.number||t.seriesNumber)||"";return rs(d?"Cargando capítulo "+d+"…":"Cargando capítulo…"),void cs(a,function(e){e?ss(e):ee.streamError||rs("Sin fuente de reproducción")})}}}}function us(e,t){if(e&&e.externalUrl&&!e.streamUrl){try{window.__xuperOpenExternalItem?window.__xuperOpenExternalItem(e):window.xuperDesktopInfo&&window.xuperDesktopInfo.openExternalUrl(e.externalUrl)}catch(_){}return}Oe||gl(),(ee.channelsOpen||qe&&qe.classList.contains("is-active"))&&Ws();var a=!t||!ee.playerEpisode||ee.playerEpisode===t||ee.playerEpisode.id===t.id,r="detail"===ee.screen&&Fe&&!!Fe.src&&ee.playerItem===e&&a;ee.playerMode="vod",Ss=!1,e&&ee.playerItem!==e&&vo(),e&&(ee.playerItem=e),t&&(ee.playerEpisode=t),e&&po(e),ee.playerReturn={screen:"detail",focus:ee.focus};var i=n("screen-player"),o=n("screen-detail");i&&(i.classList.remove("is-mini"),i.classList.add("is-active")),o&&o.classList.remove("is-active"),ee.screen="player",Oe.classList.add("is-vod"),Us(),kt(Oe),$r(),r?ee.streamError||(Xl(),rs(""),ls()):(Vo(ee.playerItem,"Cargando "+(ee.playerItem&&ee.playerItem.title||"")+"…"),ds(ee.playerItem,ee.playerEpisode))}function ps(e,t,a){var n=document.getElementById("screen-player");n&&n.classList.remove("is-mini"),_i&&ko();var r=document.getElementById("player-vod-infobar");r&&r.classList.remove("is-active"),"vod"!==e||"detail"!==ee.screen?(Oe||gl(),"live"===e&&Ha(),ee.playerMode=e,t&&ee.playerItem!==t&&vo(),ee.playerItem=t||null,ee.playerEpisode=a||null,"vod"===e&&t&&po(t),ee.playerReturn={screen:ee.screen,focus:ee.focus},ee.channelsOpen=!1,Pe.classList.remove("is-active"),qe.classList.remove("is-active"),Oe.classList.toggle("is-vod","vod"===e),Us(),qt("player"),kt(Oe),Us(),"vod"===e?($r(),Vo(ee.playerItem,"Cargando "+(ee.playerItem&&ee.playerItem.title||"")+"…"),ds(ee.playerItem,ee.playerEpisode)):(Wr(),Hs(J[ee.channel]))):us(t,a)}var fs=0,vs=null,hs=null,gs=-1,ms=0,ys=-1,bs=0,Cs=0,ws=!1,Ss=!1,xs=0,Ms=0,ks=0,_s=[],Ls=null,Ts="",Es=-1,Ds=0,Is=0,As=0,Os="",Ps=0,qs=!1;function Ns(e){try{var t=Fe&&Fe.buffered;_s.push({ev:e,t:Math.round(10*(Number(Fe&&Fe.currentTime)||0))/10,rs:Fe&&Fe.readyState||0,err:Fe&&Fe.error&&Fe.error.code||0,buf:t&&t.length?Math.round(t.end(t.length-1)):0,b0:t&&t.length?Math.round(t.start(t.length-1)):0,ns:Fe&&Fe.networkState||0,ch:String(J[ee.channel]&&J[ee.channel].name||"").slice(0,40)}),_s.length>60&&_s.shift(),Ls||(Ls=setTimeout(function(){Ls=null;var e=_s;if(_s=[],e.length)try{U("liveLog",{events:e},function(){},8e3)}catch(e){}},1500))}catch(e){}}function Fs(){hs&&(clearTimeout(hs),hs=null)}function Rs(){Cs=0,ws=!1}function Bs(e,t){Fs(),"live"===ee.playerMode&&Fe&&"player"===ee.screen&&(Cs=Number(Fe.currentTime)||0,hs=setTimeout(function(){if(hs=null,"live"===ee.playerMode&&Fe&&"player"===ee.screen&&!ee.streamError){var t=Number(Fe.currentTime)||0;if(Fe.paused){if(!ws)try{var a=Fe.play();a&&a.catch&&a.catch(function(){}),Ns("resume")}catch(e){}Bs(e)}else if(t>Cs+.8)Bs(e);else{var n=0;try{Fe.buffered&&Fe.buffered.length>0&&(n=Fe.buffered.end(Fe.buffered.length-1))}catch(e){}if("live"===ee.playerMode&&n>t+1.5&&Fe.readyState>=3)Bs(e);else{if(n>t+1&&"vod"===ee.playerMode)try{return Fe.currentTime=Math.min(n-.5,t+5),Ns("nudge"),void Bs(25e3)}catch(e){}if(ms<2)return ms++,Rs(),Ns("stall"+(Fe.readyState||0)),Ns("reload"),void Hs(__xLiveNow||J[ee.channel],!0,!0);Ns("freeze"+(Fe.readyState||0)),Bs(3e4)}}}},e||2e4))}function Hs(e,t,a){if(vs&&(clearTimeout(vs),vs=null),e||(e=J[ee.channel]),e&&(e.channelCode||e.streamUrl)){__xLiveNow=e;if(J&&J.length){var n=J.indexOf(e);n>=0&&(ee.channel=n)}!function(ch){try{var t=ch||J[ee.channel],a=t?se(t):"";if(!a)return;ne.liveChannel=a;var n=ne.recentChannels||[];for(var i=n.length-1;i>=0;i--)n[i]===a&&n.splice(i,1);n.unshift(a),n.length>5&&(n.length=5),ne.recentChannels=n,__xfavPersist()}catch(x){}}(e),gs!==ee.channel&&(gs=ee.channel,ms=0,ys=-1,bs=0,Ms=0,ks=0),Fs(),Ns("zap");try{Fe&&(Fe.pause(),Fe.removeAttribute("src"),Fe.load())}catch(e){}var r=function(){var t=++fs;rs("Cargando señal "+(e.name||"")+"…"),U("resolveLive",e.streamUrl?{streamUrl:e.streamUrl,channelCode:e.channelCode||"",force:a?1:0,name:e.name||""}:{channelCode:e.channelCode,force:a?1:0,name:e.name||""},function(e,a){if(t===fs){if(e||!a||!1===a.returnValue){Fs();try{Fe&&(Fe.pause(),Fe.removeAttribute("src"),Fe.load())}catch(e){}var n=String(e||""),i=/200001|版本已停止使用/i.test(n)||-1!==n.indexOf("portal200001"),o=i?"Señal temporalmente no disponible en el servidor. Reconectando…":"No se pudo conectar con la señal"+(e?": "+e:"");return ee.streamError=o,rs(ee.streamError),void(i&&"live"===ee.playerMode&&!window.__liveRetrying200001&&(window.__liveRetrying200001=!0,vs=setTimeout(function(){window.__liveRetrying200001=!1,"live"===ee.playerMode&&t===fs&&(console.log("[live] auto-reintentando conexión tras respuesta del servidor..."),r())},4e3)))}V("live",a);var l=a.proxyPath||a.url;if(!l){Fs();try{Fe&&(Fe.pause(),Fe.removeAttribute("src"),Fe.load())}catch(e){}return ee.streamError="Señal no disponible",void rs(ee.streamError)}rs(""),Wr(),ss(l)}})};t?r():vs=setTimeout(r,180)}}function Vs(){var e=n("vod-mode-badge");if(e){var t="smooth"===ee.streamMode;e.classList.toggle("is-on",t),e.textContent=t?"Modo Fluido":""}}function Us(){var e="live"===ee.playerMode,t=(e&&__xLiveNow)||J[ee.channel]||{},a=Pe.querySelector(".pi-index"),n=Pe.querySelector(".pi-name"),r=Pe.querySelector(".pi-date"),i=Pe.querySelector(".pi-range"),o=Pe.querySelector(".pi-now"),l=Pe.querySelector(".pi-next"),c=Pe.querySelector(".pi-uhd"),d=Pe.querySelector(".pi-logo");if(e)Ue&&Ue.classList.remove("is-active"),a.style.display="block",a.textContent=s(t.index||ee.channel+1),n.textContent=t.name||"",r.textContent=function(){try{var e=new Date;return["Dom","Lun","Mar","Mié","Jue","Vie","Sáb"][e.getDay()]+" "+e.getDate()+" "+["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][e.getMonth()]}catch(e){return""}}(),i.style.display=t.time?"block":"none",i.textContent=t.time||"",o.style.display="block",o.textContent=function(e){var t=String(e||"").replace(/^\s+|\s+$/g,"");return!t||/^en vivo$/i.test(t)?"":t}(t.now),l.style.display=t.next?"block":"none",t.next&&(l.textContent="Siguiente: "+t.next),c.style.display=t.uhd?"block":"none",d.style.display="block",d&&(t.logo?d.style.backgroundImage="url("+t.logo+")":d.style.backgroundImage="");else{Pe&&(Pe.classList.remove("is-active"),Pe.style.display="none"),Vs();var p=ee.playerItem||u[0];if(je)if(_(p)&&ee.playerEpisode){var f=ee.playerEpisode.title||ee.playerEpisode.name,v=ee.playerEpisode.number||ee.playerEpisode.seriesNumber,h=f||(v?"Capítulo "+v:"");je.textContent=h?p.title+" - "+h:p.title}else je.textContent=p.title;ze&&(ze.src=p.poster||p.cover||"assets/original/common/bg_placehoder_vertical.png"),Hr(Yl(),Zl())}for(var g in ot)ot.hasOwnProperty(g)&&ot[g].classList.toggle("is-current",ot[g]._channel===ee.channel);var m=qe&&qe.querySelectorAll(".pc-recent-chip");if(m)for(var y=0;y<m.length;y++)m[y].classList.toggle("is-current",m[y]._channel===ee.channel);zs(),ee.channelsOpen?Pe&&(Pe.classList.remove("is-active"),Pe.style.display="none"):e&&Pe&&(Pe.style.display="")}function zs(){var e=Pe.querySelector(".pi-quality"),t=Pe.querySelector(".pi-scale"),a=Pe.querySelector(".pi-func");e&&t&&a&&(e.style.left="517.5px",t.style.left=e.offsetLeft+e.offsetWidth+30+"px",a.style.left=t.offsetLeft+t.offsetWidth+30+"px")}function js(){if("live"===ee.playerMode){Pe&&Pe.classList.remove("is-active"),ee.channelsOpen=!0,qe.classList.add("is-active"),bl(),Ll(ee.channel),Fa(),function(){if(qe){var e=qe.querySelector(".pc-categories"),t=e?e.querySelector(".pc-cat-pill.is-selected"):null;e&&t&&xl(e,t)}}();var e=ot[ee.channel];if(e){kt(e);var t=e.parentNode,a=111*ee.channel;(a<t.scrollTop||a+109.5>t.scrollTop+t.clientHeight)&&St(t,null,Math.max(0,a-120),180)}}}function Ws(){Pa&&ml(),Oa="",ee.channelsOpen=!1,qe&&qe.classList.remove("is-active"),"player"===ee.screen&&(Us(),Wr(),kt(Oe))}function Xs(){var i=n("app");if(i){var l=window.innerWidth||document.documentElement&&document.documentElement.clientWidth||0,s=window.innerHeight||document.documentElement&&document.documentElement.clientHeight||0;l&&s||(l=1920,s=1080);var pw=Math.floor(screen&&screen.width||0),ph=Math.floor(screen&&screen.height||0),mode=ne&&ne.uiScaleMode,sx=l/1920,sy=s/1080,fit=Math.min(sx,sy),fill=!1;if("hd"===mode){fit=Math.min(sx,sy),l>1280&&(fit*=2/3),sx=sy=fit}else{var ratio=Math.max(sx,sy)/Math.min(sx,sy);(ratio<=1.06||!isFinite(ratio))&&(fill=!0);if(!fill){var uni=Math.min(sx,sy);sx=uni,sy=uni}}(!isFinite(sx)||sx<=0||!isFinite(sy)||sy<=0)&&(sx=sy=1,fill=!1);var d=Math.max(0,Math.round((l-1920*sx)/2)),u=Math.max(0,Math.round((s-1080*sy)/2));i.classList.toggle("is-small-ui",fit<=.7);i.style.left=d+"px",i.style.top=u+"px",i.style.webkitTransform="scale("+sx+","+sy+")",i.style.transform="scale("+sx+","+sy+")",window.__xuperViewport={w:l,h:s,scale:fit,scaleX:sx,scaleY:sy,fill:fill,uiScaleMode:mode||"auto",panelW:pw,panelH:ph}}}
/* ===== Botón +18 del menú lateral (solo con contenido +18 activo) ===== */
var xpAdultOnly=false,xpAdultTabEl=null,xpKeepAdult=false,xpAdultSnap=null;
function xpParentalBlocksAdult(){
  try{var st=JSON.parse(localStorage.getItem("xuper_parental_v1")||"null");return !!(st&&st.enabled)}catch(e){return false}
}
function xpIsAdultChannel(ch){
  if(!ch)return false;
  try{
    if(ga&&ee.adultEnabled&&(String(ga.id)==="76208"||/(^|[^a-z])(18\+|\+18|adults?|adultos?|xxx)([^a-z]|$)/i.test(String(ga.name||""))))return true;
  }catch(e){}
  var meta=[ch.categoryName||"",ch.category||"",ch.group||"",ch.groupTitle||"",ch.cat||"",ch.tags||""].join(" ");
  var nm=String(ch.name||"");
  if(/(^|[^a-z])(xxx|adults?|adultos?|porno|porn|sexo|sexual|erotic|erotica|eroticos|onlyfans|18\+|\+18|playboy|redtraffic|brazzers|bangbros|hentai|xhamster|xnxx|xvideos)([^a-z]|$)/i.test(meta))return true;
  if(/(^|[^a-z])adult([^a-z]|$)/i.test(meta)&&!/adult\s*(swim|animation)|pop\s*adult/i.test(meta+" "+nm))return true;
  if(/(^|[^a-z])(xxx|porn|porno|erotic|onlyfans|18\+|\+18|playboy|redtraffic|brazzers|bangbros|hentai|xhamster|xnxx|xvideos|adultos?)([^a-z]|$)/i.test(nm))return true;
  if(/(^|[^a-z])adult([^a-z]|$)/i.test(nm)&&!/adult\s*(swim|animation)|pop\s*adult/i.test(nm))return true;
  return false;
}
function xpAdultAllowed(){return !!(ee&&ee.adultEnabled)}
function xpUpdateAdultTabSel(){
  if(!xpAdultTabEl)return;
  if(xpAdultOnly&&xpAdultAllowed()){
    for(var i=0;i<et.length;i++){if(et[i])et[i].classList.remove("is-selected")}
    xpAdultTabEl.classList.add("is-selected");
  }else{
    xpAdultTabEl.classList.remove("is-selected");
    for(var j=0;j<et.length;j++){if(et[j])et[j].classList.toggle("is-selected",j===ee.tab)}
  }
}
function xpRenderTvList(target){
  try{$a(Aa,typeof target==="number"?target:ee.channel);Ll()}catch(e){}
}
function xpFindAdultCategory(){
  var pools=[];
  try{if(ha&&ha.length)pools.push(ha)}catch(e){}
  try{pools.push(va)}catch(e){}
  for(var p=0;p<pools.length;p++){
    var list=pools[p]||[];
    for(var i=0;i<list.length;i++){
      var c=list[i];if(!c)continue;
      var nm=String(c.name||"");
      if(String(c.id)==="76208"||/^(\+?18\+?|18)$/i.test(nm)||/(^|[^a-z])(18\+|\+18|adults?|adultos?|xxx)([^a-z]|$)/i.test(nm))return c;
    }
  }
  return null;
}
function xpRestoreAdultSnap(){
  var p=xpAdultSnap;
  if(!p)return false;
  xpAdultSnap=null;
  try{
    if(typeof xpSourceActive!=="undefined"&&xpSourceActive)return false;
    if(ga){
      var cn=String(ga.name||"");
      var is18=String(ga.id)==="76208"||/^(\+?18\+?|18)$/i.test(cn)||/(^|[^a-z])(18\+|\+18|adults?|adultos?|xxx)([^a-z]|$)/i.test(cn);
      if(!is18)return false;
    }
    __xLiveBase.splice(0,__xLiveBase.length);
    for(var i=0;i<p.list.length;i++)__xLiveBase.push(p.list[i]);
    ga=p.ga||ga;
    if(p.fav){
      __xSetFav(true,{silent:true,key:p.key,index:p.channel});
    }else{
      Aa=false;J=__xLiveBase;
      var idx=p.channel;
      if(p.key){
        for(var k=0;k<J.length;k++){if(se(J[k])===p.key){idx=k;break}}
      }
      ee.channel=J.length?Math.max(0,Math.min(J.length-1,idx)):0;
    }
    try{Fa()}catch(e){}
    try{if(qe){var b=qe.querySelector(".pc-cat-badge");if(b&&ga)b.textContent=ga.name}}catch(e){}
    return true;
  }catch(e){return false}
}
function xpShowAdultList(){
  if(!xpAdultAllowed()){try{xpSyncAdultTab()}catch(e){}return}
  try{if(ee.screen!=="home")qt("home")}catch(e){}
  try{if(typeof xpSourceActive!=="undefined"&&xpSourceActive&&typeof xpRestoreTv==="function"){xpRestoreTv();xpSourceReturnTab=null}}catch(e){}
  xpAdultOnly=true;
  var prevFav=!!Aa,prevList=__xLiveBase.slice(),prevChannel=ee.channel,prevKey=J[ee.channel]?se(J[ee.channel]):"",prevGa=ga;
  if(Aa){try{__xSetFav(!1,{silent:!0})}catch(e){}}
  xpKeepAdult=true;
  try{if(ee.tab!==0)Zt(0,!1)}catch(e){}finally{xpKeepAdult=false}
  var idxs=Ka();
  var cat=xpFindAdultCategory();
  var portalStale=!!(cat&&ga&&String(ga.id)===String(cat.id)&&typeof wa!=="undefined"&&String(wa)!==String(cat.id));
  if(!idxs.length||portalStale){
    if(cat){
      try{
        if(!xpAdultSnap){xpAdultSnap={list:prevList,channel:prevChannel,key:prevKey,ga:prevGa,fav:prevFav}}
        Ua(cat,function(){
          try{
            if(!xpAdultOnly||!xpAdultAllowed())return;
            xpAdultOnly=true;
            xpRenderTvList(ee.channel);
            xpUpdateAdultTabSel();
            var rows=tt.filter(function(r){return r&&r._channel===ee.channel})[0]||tt[0]||me;
            if(rows)kt(rows);
          }catch(e){}
        });
        xpUpdateAdultTabSel();
        return;
      }catch(e){}
    }
  }
  var target=(xpIsAdultChannel(J[ee.channel])&&idxs.indexOf(ee.channel)>=0)?ee.channel:(idxs[0]||0);
  try{$a(Aa,target);Ll()}catch(e){}
  xpUpdateAdultTabSel();
  try{
    var row=tt.filter(function(r){return r&&r._channel===target})[0]||tt[0]||me;
    if(row)kt(row);
  }catch(e){}
}
function xpSyncAdultTab(){
  var tabs=n("home-tabs");
  if(!tabs)return;
  var allowed=xpAdultAllowed();
  if(!allowed){
    if(xpAdultTabEl&&xpAdultTabEl.parentNode)xpAdultTabEl.parentNode.removeChild(xpAdultTabEl);
    xpAdultTabEl=null;
    if(xpAdultOnly){
      xpAdultOnly=false;
      try{xpRestoreAdultSnap()}catch(e){}
      try{xpRenderTvList(ee.channel)}catch(e){}
    }
    for(var k=0;k<et.length;k++){if(et[k])et[k].classList.toggle("is-selected",k===ee.tab)}
    return;
  }
  if(!xpAdultTabEl||xpAdultTabEl.parentNode!==tabs){
    if(xpAdultTabEl&&xpAdultTabEl.parentNode)xpAdultTabEl.parentNode.removeChild(xpAdultTabEl);
    var el=a("div","tab-item focusable xp-adult-tab");
    el.appendChild(a("div","tab-pill"));
    var ic=a("div","tab-icon");
    ic.innerHTML='<svg viewBox="0 0 33 33" aria-hidden="true" focusable="false"><rect x="7" y="14" width="19" height="14" rx="2.6" fill="none" stroke="currentColor" stroke-width="2.4"></rect><path d="M11 14v-3a5.5 5.5 0 0 1 11 0v3" fill="none" stroke="currentColor" stroke-width="2.4"></path><circle cx="16.5" cy="21" r="2.1" fill="currentColor"></circle></svg>';
    el.appendChild(ic);
    el.appendChild(a("div","tab-title","+18"));
    el.setAttribute("role","button");
    el.setAttribute("aria-label","Canales para adultos +18");
    el.setAttribute("title","Canales para adultos (+18)");
    el._xpAdultTab=true;
    el._activate=function(){xpShowAdultList()};
    el._onMove=function(dir){
      if(dir==="left"){if(et[0])kt(et[0]);return true}
      if(dir==="right"){if(et[1])kt(et[1]);return true}
      if(dir==="down"){
        if(xpAdultOnly){
          var r=tt.filter(function(x){return x&&x._channel===ee.channel})[0]||tt[0]||me;
          if(r&&r!==el)kt(r);
          return true;
        }
        return false;
      }
      return false;
    };
    var ref=(et[0]&&et[0].parentNode===tabs)?et[0]:null;
    if(ref&&ref.nextSibling)tabs.insertBefore(el,ref.nextSibling);else tabs.appendChild(el);
    xpAdultTabEl=el;
  }
  for(var ti=0;ti<et.length;ti++){
    (function(tab){
      if(!tab||tab._xpAdultWrapped)return;
      var orig=tab._activate;
      tab._activate=function(){
        if(xpAdultOnly){
          xpAdultOnly=false;
          try{xpRestoreAdultSnap()}catch(e){}
          try{if(ee.screen==="home"){ $a(Aa,ee.channel);Ll() }}catch(e){}
        }
        var res=orig.apply(this,arguments);
        try{xpUpdateAdultTabSel()}catch(e){}
        return res;
      };
      tab._xpAdultWrapped=true;
    })(et[ti]);
  }
  xpUpdateAdultTabSel();
}
(function(){
  try{
    var origZt=Zt;
    Zt=function(e,t){
      var leaving=xpAdultOnly&&!xpKeepAdult&&e!==0;
      if(leaving){
        xpAdultOnly=false;
        try{xpRestoreAdultSnap()}catch(_){}
        try{if(ee&&ee.screen==="home"){ $a(Aa,ee.channel);Ll() }}catch(_){}
      }
      var res=origZt.apply(this,arguments);
      if(xpAdultOnly&&xpAdultAllowed()&&ee&&ee.screen==="home"&&!Aa&&J!==__xLiveBase){try{xpRenderTvList(ee.channel)}catch(_){}}
      try{xpUpdateAdultTabSel()}catch(_){}
      return res;
    };
    if(typeof window.switchTab==="function")window.switchTab=Zt;
  }catch(e){}
})();
(function(){
  try{
    var origQt=Qt,xpQtTimer=null;
    Qt=function(){
      var res=origQt.apply(this,arguments);
      try{
        if(xpAdultOnly&&xpAdultAllowed()){
          if(xpQtTimer)clearTimeout(xpQtTimer);
          xpQtTimer=setTimeout(function(){
            xpQtTimer=null;
            try{if(xpAdultOnly&&xpAdultAllowed()&&ee&&ee.screen==="home")xpShowAdultList()}catch(e){}
          },180);
        }
      }catch(e){}
      return res;
    };
  }catch(e){}
})();
function $s(){var t=n("screen-welcome");(t=t&&t.querySelector(".welcome-version"))&&(t.textContent="V 2.0"),Xs(),window.addEventListener("resize",function(){Xs(),setTimeout(Xs,180)},!1),window.addEventListener("orientationchange",Xs,!1),document.addEventListener("visibilitychange",Xs,!1),document.addEventListener("fullscreenchange",Xs,!1),window.visualViewport&&window.visualViewport.addEventListener("resize",Xs,!1),function(){try{window.ResizeObserver&&new ResizeObserver(function(){Xs()}).observe(document.documentElement)}catch(e){}}(),setInterval(function(){var w=window.innerWidth,h=window.innerHeight;(!window.__xuperViewport||window.__xuperViewport.w!==w||window.__xuperViewport.h!==h)&&Xs()},800),setTimeout(Xs,250),setTimeout(Xs,1200),setTimeout(Xs,3e3),document.addEventListener("keydown",Vt,!1),document.addEventListener("keyup",function(e){if(461===(e.keyCode||e.which)||"Back"===e.key||"GoBack"===e.key){if(Date.now()-Ft<450)return e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation());Vt(e)}},!1),window.addEventListener("popstate",function(){Date.now()-Ft<450||Rt()},!1);var a,r,i=0;document.addEventListener("mouseover",function(e){var t=Date.now();if(!(t-Ft<500||t-i<80)){i=t;var a=o(e.target,".focusable");a&&Ct(a)&&ee.focus!==a&&kt(a,!0)}},!1),document.addEventListener("click",function(e){var t=o(e.target,".focusable");if(t)return kt(t,!0),void(t._activate?t._activate(e):t.click&&t!==e.target&&t.click());if(La){if(!o(e.target,".dialog-addons-box"))return void sn()}else if(ut){if(!o(e.target,".catalog-filter-card"))return void ir()}else if(ft){if(!o(e.target,".pc-favorite-box"))return void kl()}else if(tr||Ot&&Ot.isOpen("seasonPopup")){if(!o(e.target,".season-popup"))return void ar()}else if(ee.categoryPickerOpen){if(!o(e.target,".player-categories")&&!o(e.target,".pcat-box"))return void Sl()}else if(ee.episodeBrowserOpen){if(!o(e.target,"#player-episodes"))return void Po()}else"player"===ee.screen&&(o(e.target,".player-channels")||o(e.target,".player-infobar")||o(e.target,".player-vod-infobar")||(ee.channelsOpen?js():ee.infobar?Xr():Wr()))},!1),window.addEventListener("wheel",function(e){var t=e.deltaY||e.wheelDelta||0;if(t){var a=l(e.target,!1);if(a)return St(a,null,a.scrollTop+(t>0?140:-140),160),void(e.preventDefault&&e.preventDefault());var n=l(e.target,!0);return n?(St(n,n.scrollLeft+(t>0?240:-240),null,160),void(e.preventDefault&&e.preventDefault())):void 0}},!1);try{nr()}catch(a){console.error("buildSearch error:",a)}try{window.webOS&&"function"==typeof window.webOS.deviceInfo&&window.webOS.deviceInfo(function(e){if(e&&(e.version||e.versionMajor||e.sdkVersion)){var t=parseFloat(String(e.version||e.versionMajor||e.sdkVersion||""));!isNaN(t)&&t>0&&(sl=t)}})}catch(a){}try{!function(){if(F()){var e=v.serviceId||"com.webosflux.xuptertv.fidelity.service";try{window.webOS.service.request("luna://"+e,{method:"keepAlive",parameters:{subscribe:!0},resubscribe:!0,onSuccess:function(){},onFailure:function(){}})}catch(e){}setInterval(function(){try{window.webOS.service.request("luna://"+e,{method:"heartbeat",parameters:{},onSuccess:function(){},onFailure:function(){}})}catch(e){}},15e3)}}()}catch(a){}try{U("prewarm",{},function(){})}catch(a){}a=n("welcome-loading-img"),r=1,yt&&(clearInterval(yt),yt=null),bt&&(clearTimeout(bt),bt=null),bt=setTimeout(function(){Ut()},4500),yt=setInterval(function(){++r>16?Ut():a&&(a.src="assets/original/welcome/img_welcome_loading"+r+".png")},250);try{W()}catch(a){g.loading=!1,g.error=a&&a.message?a.message:"No se pudo iniciar la carga del catálogo",X(),console.error("loadVodCatalog error:",a)}try{Xa()}catch(a){console.error("loadLiveChannels error:",a)}setTimeout(function(){try{on(!0)}catch(e){}},6e3),window.__xuper={version:"4.34.4",state:ee,isFavorite:xpIsLiveFavorite,toggleFavorite:xpToggleLiveFavorite,filterFavorites:xpFilterFavoriteChannels,vod:u,get channels(){return J},api:g,portal:m,service:U,refreshPortal:z,reloadVod:W,resetLiveCats:function(){ma=!1},playVod:function(e,t){ps("vod",e,t)},seasonal:function(rails){if(!rails||!rails.length)return;var norm=function(v){var t=String(v||"").toLowerCase();try{return t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim()}catch(e){return t}},map={},keys=[];rails.forEach(function(r){(r.items||[]).forEach(function(i){if(i&&i.id)map[String(i.id)]={row:r.title,badge:r.badge}})});var apply=function(item,m){item.row=m.row;var cats=String(item.category||"").split(",").filter(Boolean);if(cats.indexOf("destacado")<0)cats.push("destacado");item.category=cats.join(",");if(m.badge)item.badge=m.badge};for(var i=0;i<u.length;i++){var m=u[i]&&map[String(u[i].id)];if(!m)continue;apply(u[i],m);var k=norm(u[i].title);if(k&&k.length>=6)keys.push({k:k,m:m})}if(keys.length)for(var j=0;j<u.length;j++){var t=norm(u[j]&&u[j].title);if(!t)continue;for(var q=0;q<keys.length;q++){if(t===keys[q].k||t.indexOf(keys[q].k+" ")===0||keys[q].k.indexOf(t+" ")===0){apply(u[j],keys[q].m);break}}}try{Qt(),Zt(ee.tab,!1)}catch(e){}},applyCatalog:function(fn){if(typeof fn!=="function")return;for(var i=0;i<u.length;i++){try{fn(u[i])}catch(e){}}try{Qt(),Zt(ee.tab,!1)}catch(e){}},skipWelcome:Ut,show:function(e){"home"===e?Ut():"detail"===e?Gn(u[0]):"search"===e?sr():"settings"===e?br():"player"===e?ps("live"):qt(e)},selectTab:function(e){Ut(),Zt(e,!0)},openDetail:function(e){Gn(u[e]||u[0])},openSearch:sr,openSettings:br,openPlayer:function(e,t){ps(e||"live",u[t]||null)},focus:function(e){var t="string"==typeof e?document.querySelector(e):e;t&&kt(t)},key:function(e){Vt({keyCode:e,preventDefault:function(){}})},search:function(e){sr(),pr(e)},settingsPanel:function(e){br(),Cr(e,!0)}},function(){var e=String(location.search||"").replace(/^\?/,"");if(e){for(var t={},a=e.split("&"),n=0;n<a.length;n++)if(a[n]){var r=a[n].split("=");t[decodeURIComponent(r[0])]=decodeURIComponent(r.slice(1).join("=")||"")}if(void 0!==t.ch){var i=parseInt(t.ch,10)||0;ee.channel=Math.max(0,Math.min(J.length-1,i))}var o=t.screen||"home";if("welcome"!==o&&(Ut(),void 0!==t.tab?Zt(parseInt(t.tab,10)||0,!0):(Zt(0,!1),void 0!==et&&et&&et[0]?kt(et[0]):me&&kt(me)),"detail"===o?Gn(u[parseInt(t.vod,10)||0]):"search"===o?(sr(),t.q&&pr(t.q)):"settings"===o?(br(),void 0!==t.panel&&Cr(parseInt(t.panel,10)||0,!0)):"player"===o&&(ps("vod"===t.mode?"vod":"live",u[parseInt(t.vod,10)||0]),"1"===t.channels&&js()),t.focus)){var l=document.querySelector(t.focus);l&&kt(l)}}}()}function Gs(){ns(),fr()}var Js=null,Ks=null,Qs=[];function Ys(e){if(e&&e.src){try{var t=e.style.display,a=e.style.visibility,n=e.style.opacity,r=e.style.transform,i=e.style.webkitTransform;e.style.display="none",e.offsetHeight,e.style.display=t||"",e.style.visibility="hidden",e.offsetHeight,e.style.visibility=a||"",e.style.opacity="0.99",e.offsetHeight,e.style.opacity=n||"1",e.style.webkitTransform=i||"",e.style.transform=r||"",e.offsetHeight,r&&(e.style.transform=r),i&&(e.style.webkitTransform=i)}catch(e){}try{if(e.paused&&!ws){var o=e.play();o&&o.catch&&o.catch(function(){})}}catch(e){}}}function Zs(){if(!document.hidden){var e=Js||{};Fe&&Fe.src&&("live"!==ee.playerMode||e.live||e.vod)&&Ys(Fe),Sa&&Sa.src&&(e.preview||!Sa.paused)&&Ys(Sa)}}function ec(){Ks&&clearTimeout(Ks);for(var e=0;e<Qs.length;e++)clearTimeout(Qs[e]);Qs=[],Ks=setTimeout(Zs,150);for(var t=[600,1400,2600],a=0;a<t.length;a++)Qs.push(setTimeout(Zs,t[a]))}function tc(){if(document.hidden){Js={live:!(!Fe||!Fe.src||Fe.paused),vod:!(!Fe||!Fe.src||Fe.paused),preview:!(!Sa||!Sa.src||Sa.paused)};try{fr()}catch(e){}}else ec()}window.__xuperRestartLive=function(){try{var e=__xLiveNow||(J&&J[ee.channel]);if(Hs)Hs(e)}catch(e){}},window.__xuperReloadVod=function(){try{if(vl)vl()}catch(e){}},window.addEventListener("beforeunload",Gs),window.addEventListener("unload",Gs),window.addEventListener("pagehide",function(){try{fr()}catch(e){}}),document.addEventListener("visibilitychange",tc),document.addEventListener("webkitvisibilitychange",tc),document.addEventListener("webOSLaunch",ec),document.addEventListener("webOSRelaunch",ec),window.addEventListener("focus",ec),window.addEventListener("pageshow",ec),window.onerror=function(e,t,a,n,r){try{console.error("[XuperTV error] "+e+" at "+t+":"+a+(n?":"+n:"")),ee&&"welcome"===ee.screen&&Ut()}catch(e){}return!1},"loading"===document.readyState?document.addEventListener("DOMContentLoaded",$s):$s()}();