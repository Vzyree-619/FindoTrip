from pathlib import Path
import re,json,hashlib,subprocess,collections
root=Path(__file__).resolve().parents[3]; vault=root/'docs/FindoTrip Context Vault'
paths=[root/p for p in subprocess.check_output(['git','ls-files'],cwd=root,text=True).splitlines()]
texts={}
for p in paths:
 if p.suffix.lower() in {'.ts','.tsx','.js','.jsx','.cjs','.mjs','.json','.md','.prisma','.yml','.yaml','.css','.html','.sh'} or p.name=='Jenkinsfile':
  try: texts[p.relative_to(root).as_posix()]=p.read_text()
  except (UnicodeDecodeError,FileNotFoundError): pass

def clean(s):
 s=re.sub(r'/\*.*?\*/',lambda m:'\n'*m.group().count('\n'),s,flags=re.S)
 return re.sub(r'^\s*//.*$', '',s,flags=re.M)
schema=clean(texts['prisma/schema.prisma'])
models={m.group(1):m.group(2) for m in re.finditer(r'^model (\w+)\s*\{(.*?)^\}',schema,re.M|re.S)}
enums={m.group(1):m.group(2) for m in re.finditer(r'^enum (\w+)\s*\{(.*?)^\}',schema,re.M|re.S)}
delegates={k[0].lower()+k[1:]:k for k in models}
rows=[]; missing=collections.defaultdict(list)
for name,s in sorted(texts.items()):
 if not name.startswith('app/'):continue
 c=clean(s)
 db=sorted(set(re.findall(r'\b(?:prisma|tx)\.(\w+)\.(\w+)\s*\(',c)))
 for d,op in db:
  if d not in delegates:missing[d].append(name)
 exports=sorted(set(re.findall(r'export\s+(?:default\s+)?(?:async\s+)?(?:function|const|class)\s+(\w+)',c)))
 guards=sorted(set(re.findall(r'\b(require\w+|getUserId|getUser)\s*\(',c)))
 inputs=sorted(set(re.findall(r'(?:formData|form|searchParams|url\.searchParams)\.get(?:All)?\([\'"]([^\'"]+)',c)))
 intents=sorted(set(re.findall(r'(?:intent|action|_action)\s*===?\s*[\'"]([^\'"]+)',c)+re.findall(r'case\s+[\'"]([^\'"]+)',c)))
 imports=sorted(set(re.findall(r'(?:from\s+|import\s*)[\'"](~[^\'"]+)[\'"]',c)))
 flags=[(i,l.strip()) for i,l in enumerate(s.splitlines(),1) if re.search(r'TODO|FIXME|simulate|mock (?:data|response|secure)|placeholder implementation|Math\.random',l,re.I) and 'placeholder=' not in l]
 rows.append(dict(file=name,lines=len(s.splitlines()),exports=exports,db=['.'.join(x) for x in db],guards=guards,inputs=inputs,intents=intents,imports=imports,flags=flags,sha256=hashlib.sha256(s.encode()).hexdigest()))
(vault/'Inventories/source-index.json').write_text(json.dumps(rows,indent=2)+'\n')
intro='---\ntags: [findotrip, inventory]\nstatus: static-analysis\n---\n\n'
links=lambda name:f'[{name}](file:///Users/fidaali/FindoTrip/{name})'
# Obsidian supports local absolute URI source links, distinct from conversational file links.
out=[intro+'# Route source inventory\n\nGenerated from tracked source on 2026-10-29. These are **candidate route files**, not a verified Remix route manifest. Nested legacy folders and flat filenames may not all be registered under the configured Remix v2 convention. Guards listed are detected calls, not proof of complete authorization. Inputs/intents are heuristic extraction; inspect JSON destructuring in source. See [[04 - Architecture and Route Boundaries]].\n']
for r in rows:
 if not r['file'].startswith('app/routes/'):continue
 out += [f"## {r['file']}\n\n- Source: {links(r['file'])} ({r['lines']} lines)\n- Exports: {', '.join(r['exports']) or 'no named exports detected'}\n- Identity/guard calls: {', '.join(r['guards']) or 'none detected; not a security verdict'}\n- Direct database calls: {', '.join(r['db']) or 'none detected; may delegate to services'}\n- Query/form fields: {', '.join(r['inputs']) or 'none detected'}\n- Action branches/literal cases: {', '.join(r['intents']) or 'none detected'}\n- Local dependencies: {', '.join('`'+x+'`' for x in r['imports']) or 'none'}\n"]
(vault/'Inventories/Route Inventory.md').write_text('\n'.join(out))
out=[intro+'# Server modules and client capabilities\n\nExports and direct database calls are extracted after removing block comments and whole-line comments; this is a navigation aid, not a TypeScript parser.\n']
for r in rows:
 if r['file'].startswith(('app/lib/','app/models/','app/hooks/','app/contexts/')):
  out += [f"## {r['file']}\n\n- Source: {links(r['file'])}\n- Lines: {r['lines']}\n- Exports: {', '.join(r['exports']) or 'none detected'}\n- Direct database calls: {', '.join(r['db']) or 'none detected'}\n- Dependencies: {', '.join(r['imports']) or 'none detected'}\n"]
(vault/'Inventories/Module Inventory.md').write_text('\n'.join(out))
out=[intro+'# Complete active Prisma schema\n\nSource: `prisma/schema.prisma`. Block-commented legacy models are excluded. MongoDB collections use Prisma model names unless `@@map` overrides them. Relations are Prisma declarations; MongoDB does not automatically provide relational foreign-key enforcement. This inventory preserves fields, defaults, relation annotations, and indexes.\n']
for name,body in enums.items():out += [f'## Enum {name}\n\n```prisma\nenum {name} {{{body}}}\n```\n']
for name,body in models.items():out += [f'## {name}\n\n```prisma\nmodel {name} {{{body}}}\n```\n']
(vault/'Inventories/Data Dictionary.md').write_text('\n'.join(out))
out=[intro+'# Candidate schema drift\n\nDatabase delegates found in application text but absent from the active schema. These are migration triage candidates, not compile diagnostics: aliases, raw MongoDB collections, generated clients, and inactive route files require interpretation. Block comments and whole-line comments were removed.\n']
for d,files in sorted(missing.items()):out += [f"## `{d}`\n\n"+'\n'.join('- `'+f+'`' for f in sorted(set(files)))+'\n']
(vault/'Inventories/Schema Drift.md').write_text('\n'.join(out))
out=[intro+'# Implementation gaps evidence\n\nSource marker inventory. Some TODOs are stale or inside inactive examples; treat these as leads. Manually confirmed material gaps are in [[07 - Risks and Implementation Gaps]]. No credential values are copied.\n']
for r in rows:
 if r['flags']:
  out += ['## '+r['file']+'\n\n'+'\n'.join(f'- Line {i}: `{l.replace("`", chr(39))}`' for i,l in r['flags'])+'\n']
(vault/'Inventories/Gap Evidence.md').write_text('\n'.join(out))
summary=dict(tracked_files=len(paths),text_files_scanned=len(texts),app_files=len(rows),app_lines=sum(r['lines'] for r in rows),route_files=sum(r['file'].startswith('app/routes/') for r in rows),route_loaders=sum(r['file'].startswith('app/routes/') and 'loader' in r['exports'] for r in rows),route_actions=sum(r['file'].startswith('app/routes/') and 'action' in r['exports'] for r in rows),models=len(models),enums=len(enums),schema_lines=len(texts['prisma/schema.prisma'].splitlines()),db_unknown={k:len(set(v)) for k,v in missing.items()},tests=[n for n in texts if n.startswith('tests/')],components=sum(n.startswith('app/components/') for n in texts))
(vault/'Inventories/census.json').write_text(json.dumps(summary,indent=2)+'\n')
Path('/tmp/findotrip_module_digest.txt').write_text('\n'.join(f"{r['file']} | exports={','.join(r['exports'])} | db={','.join(r['db'])}" for r in rows if r['file'].startswith(('app/lib/','app/hooks/','app/contexts/'))))
print(json.dumps(summary,indent=2))
