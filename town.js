(() => { const s = window.scene3d; s.eco.free = true; const  X = -250, Z = 190, T = [];
 const r = (a, b) => { const e = s.badRoad([X+a[0], Z+a[1]], [X+b[0], Z+b[1]]); if (e) T.push('route ' + e); else s.addRoad([X+a[0], Z+a[1]], [X+b[0], Z+b[1]]); };
 r([-60,0],[60,0]); r([0,-55],[0,55]); r([-60,0],[-60,-45]); r([60,0],[60,45]);
 const p = (id, x, z, a = 0, v = 0) => { const q = s.rectOf(id, X+x, Z+z, a, v), e = s.check(q); if (e) T.push(id + ' ' + e); else s.add(id, X+x, Z+z, a, v); };
 for (let i = 0; i < 5; i++) { p('maison', -52 + i * 10, -7.5, 0, i); p('maison', 12 + i * 10, -7.5, 0, i + 1); p('maison', -52 + i * 10, 8, Math.PI, i + 2); }
 p('sacre', 18, -28); p('marche', 24, 12, Math.PI); p('chef', -20, -28); p('place', -8, 14); p('champ', -30, 40); p('champ', 28, 40); p('fete', -44, -28); p('tour', 66, -8); p('grand', 85, 22); p('bois', -30, -44); p('pierre', -14, -44); p('grenier', 40, -26); p('atelier', 34, 26);
 window.demo = T.join(', ') + ' | posés ' + s.placed.length + ' | villes ' + s.towns.map(t => t.n); })()
