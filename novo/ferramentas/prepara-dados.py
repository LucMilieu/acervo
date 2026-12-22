"""Gera dados/flora.gz, dados/municipios.gz e dados/ucs.gz.
uso: python3 prepara-dados.py PASTA_FLORA(dwca extraido) municipios-poligonos.json cnuc.shp SAIDA
Fontes: Flora e Funga do Brasil (JBRJ), malha municipal IBGE (via npm ibge-cidades-com-poligonos), CNUC/MMA."""
import csv,gzip,json,sys,collections,re,warnings
warnings.filterwarnings('ignore'); csv.field_size_limit(10**9)
P,MU,UC,O=sys.argv[1:5]
def tsv(f): return csv.DictReader(open(f'{P}/{f}',encoding='utf8'),delimiter='\t',quoting=csv.QUOTE_NONE)
def grava(n,s):
    b=s.encode(); open(f'{O}/{n}','wb').write(gzip.compress(b,9,mtime=0)); print(n,len(b)//1024,'KB ->',len(gzip.compress(b,9))//1024,'KB')
UF='AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split()
def flora():
    rows=list(tsv('taxon.txt')); idx={r['id']:r for r in rows}
    d=collections.defaultdict(int); est={}
    for r in tsv('distribution.txt'):
        l=(r.get('locationID')or'').replace('BR-','')
        if l in UF: d[r['id']]|=1<<UF.index(l)
        if r.get('establishmentMeans'): est[r['id']]=r['establishmentMeans'][0]
    v={}
    for r in tsv('vernacularname.txt'):
        if (r.get('language')or'').upper().startswith('PORT') and r['id'] not in v: v[r['id']]=r['vernacularName'].strip().lower().replace('|',' ')
    POSTO={'VARIEDADE':'var.','SUB_ESPECIE':'subsp.'}
    def nm(r):
        i=r['infraspecificEpithet'];i='' if i=='NA' else i
        return ' '.join(x for x in [r['genus'],r['specificEpithet'],POSTO.get(r['taxonRank'],'') if i else '',i] if x and x!='NA')
    pl=[r for r in rows if r['kingdom']=='Plantae' and r['taxonRank'] in('ESPECIE','GENERO','VARIEDADE','SUB_ESPECIE') and nm(r)]
    fam=sorted({r['family'] for r in pl if r['family'] not in('','NA')}); fi={f:i for i,f in enumerate(fam)}; out={}
    for r in pl:
        a=idx.get(r['acceptedNameUsageID']) if r['taxonomicStatus']=='SINONIMO' else None
        n=nm(r); q=a or r
        if a is None and r['taxonomicStatus']=='SINONIMO': continue
        if a and n in out and not out[n][1]: continue
        if a and nm(a)==n: continue
        out[n]=(fi.get(q['family'],''),nm(a) if a else '',d[r['id']] if not a else 0,est.get(r['id'],'') if not a else '',v.get(r['id'],'') if not a else '')
    ls=['|'.join([n,str(f),a,format(m,'x') if m else '',e,p]).rstrip('|') for n,(f,a,m,e,p) in sorted(out.items())]
    grava('flora.gz',' '.join(UF)+'\n'+'|'.join(fam)+'\n'+'\n'.join(ls)); return out
def geo(itens,nome,tol):
    from shapely.geometry import shape; out=[]
    for n,g in itens:
        s=shape(g).buffer(0).simplify(tol,preserve_topology=True); rs=[]
        for p in (s.geoms if s.geom_type=='MultiPolygon' else [s]):
            if p.is_empty: continue
            for ring in [p.exterior,*p.interiors]:
                c=[(round(x*1e4),round(y*1e4)) for x,y in ring.coords]; o=[c[0][0],c[0][1]]
                for a,b in zip(c,c[1:]):
                    if a!=b: o+=[b[0]-a[0],b[1]-a[1]]
                if len(o)>=8: rs.append(o)
        if rs: b=s.bounds; out.append([n,[round(b[0]*1e4)-1,round(b[1]*1e4)-1,round(b[2]*1e4)+1,round(b[3]*1e4)+1],rs])
    grava(nome,json.dumps(out,ensure_ascii=False,separators=(',',':'))); print(len(out))
if __name__=='__main__':
    if '--so-uc' not in sys.argv: flora()
    if '--so-uc' not in sys.argv: geo(((f"{m['municipioNome']}, {m['ufSigla']}",m['poligono']) for m in json.load(open(MU))),'municipios.gz',.0015)
    import shapefile
    MI={'DE','DA','DO','DAS','DOS','E'}
    def tit(s): return ' '.join(w.lower() if i and w in MI else (w if re.fullmatch('[IVX]+',w) else w.capitalize()) for i,w in enumerate(s.split()))
    geo(((tit(r.record['nome_uc']),r.shape.__geo_interface__) for r in shapefile.Reader(UC,encodingErrors='replace').iterShapeRecords() if r.record['matlantica'] and r.shape.points),'ucs.gz',.0006)
