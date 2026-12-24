require('esbuild').buildSync({entryPoints:['src/app.tsx'],bundle:true,outfile:'site/app.js',format:'iife',jsx:'automatic',define:{'process.env.NODE_ENV':'"production"'},logLevel:'warning'});
