// Se decide antes de cargar: táctil o PC, y modelos ligeros, medios o finos. La versión patata pone IXO_PATATA siempre.
window.IXO_TACTIL = matchMedia('(pointer:coarse)').matches || !!window.IxoAndroid;
if (!window.IXO_TACTIL && (navigator.deviceMemory || 8) <= 4) window.IXO_PATATA = 1;
if (window.IxoAndroid) document.body.classList.add('android');
if (window.IXO_TACTIL) { let e = 0; try { e = JSON.parse(localStorage.getItem('ixo3d') || '{}').efe; } catch (x) {} if (!e) window.IXO_MEDIO = 1; }
if (!document.createElement('canvas').getContext('webgl2')) document.body.insertAdjacentHTML('beforeend', '<div style="position:fixed;inset:0;z-index:99;display:grid;place-content:center;text-align:center;background:#0c2b36;padding:24px">Este equipo o navegador no puede mostrar WebGL 2. Actualiza el navegador o los controladores de la tarjeta gráfica.<br><br>This device or browser does not support WebGL 2. Update your browser or graphics drivers.</div>');
