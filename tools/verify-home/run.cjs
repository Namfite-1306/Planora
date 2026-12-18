const {execFileSync}=require('node:child_process'),path=require('node:path');
for(const file of ['home.cjs','motion.cjs'])execFileSync(process.execPath,[path.join(__dirname,file)],{stdio:'inherit'});
