import onnx,numpy as np,os,sys
from onnx import numpy_helper as h, helper as H
B=int(sys.argv[1]); m=onnx.load('k/encoder.onnx'); g=m.graph
I={i.name:i for i in g.initializer}; P={o:n for n in g.node for o in n.output}
C={}
for n in g.node:
    for x in n.input: C.setdefault(x,[]).append(n)
new=[];dead=set();ok=0;sk=[];rep={}
for n in g.node:
    if n.op_type!='MatMulInteger': continue
    W=I.get(n.input[1]); dq=P.get(n.input[0])
    try:
        w=h.to_array(W); assert w.ndim==2 and w.shape[0]>=B and dq.op_type=='DynamicQuantizeLinear'
        zp=h.to_array(I[n.input[3]]) if len(n.input)>3 and n.input[3] else 0
        ca=C[n.output[0]]; assert len(ca)==1 and ca[0].op_type=='Cast'
        mu=C[ca[0].output[0]]; assert len(mu)==1 and mu[0].op_type=='Mul'
        o=[x for x in mu[0].input if x!=ca[0].output[0]][0]; sm=P[o]; assert sm.op_type=='Mul'
        s=[I[x] for x in sm.input if x in I][0]; s=h.to_array(s)
    except Exception as e: sk.append((n.name,repr(e)[:60])); continue
    f=((w.astype('f4')-np.asarray(zp).astype('f4'))*s).T  # N,K
    N,K=f.shape; nb=-(-K//B); f=np.pad(f,((0,0),(0,nb*B-K))).reshape(N,nb,B)
    ix=np.abs(f).argmax(2)[...,None]; mx=np.take_along_axis(f,ix,2); best=None
    # busca de escala com menor erro
    for r in np.linspace(.7,1.0,7):
        sc=mx*r/-8; sc=np.where(sc==0,1e-9,sc); q=np.clip(np.round(f/sc),-8,7); e=((q*sc-f)**2).sum(2,keepdims=True)
        if best is None: best=[e,sc,q]
        else:
            b=e<best[0]; best=[np.where(b,e,best[0]),np.where(b,sc,best[1]),np.where(b,q,best[2])]
    q=(best[2]+8).astype('u1'); q=q[...,0::2]|(q[...,1::2]<<4)
    a,b_=n.output[0]+'_w4',n.output[0]+'_s4'
    g.initializer.append(h.from_array(q,a)); g.initializer.append(h.from_array(best[1][...,0].astype('f4').reshape(-1),b_))
    rep[id(mu[0])]=H.make_node('MatMulNBits',[dq.input[0],a,b_],[mu[0].output[0]],domain='com.microsoft',K=K,N=N,bits=4,block_size=B,accuracy_level=4)
    dead|={id(n),id(ca[0])}; ok+=1
nodes=[rep.get(id(n),n) for n in g.node if id(n) not in dead]
while True:
    used={x for n in nodes for x in n.input}|{o.name for o in g.output}
    k=[n for n in nodes if any(o in used for o in n.output)]
    if len(k)==len(nodes): break
    nodes=k
ini=[i for i in g.initializer if i.name in used]
del g.node[:]; g.node.extend(nodes); del g.initializer[:]; g.initializer.extend(ini)
if not any(o.domain=='com.microsoft' for o in m.opset_import): m.opset_import.append(H.make_opsetid('com.microsoft',1))
onnx.save(m,f'k4/encoder{B}.onnx'); print('ok',ok,'pulados',len(sk),sk[:3],'MB',os.path.getsize(f'k4/encoder{B}.onnx')/1e6)
