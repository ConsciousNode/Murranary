import numpy as np, sys
rng=np.random.default_rng(20261213)
NCH=281; P_FOC=197/281; P_REST=575/(281*3)
base=np.array([47/575,216/575,68/575,244/575])  # R N S L, rest dist from confirm-report
PERMS=400; REPS=200; ALPHA=0.05

def tvd_stat(w):
    # w: NCH x 4, col 0 = focal; codes 0..3, -1 missing
    f=np.bincount(w[:,0][w[:,0]>=0],minlength=4).astype(float)
    r=np.bincount(w[:,1:][w[:,1:]>=0],minlength=4).astype(float)
    return 0.5*np.abs(f/f.sum()-r/r.sum()).sum()

def perm_p(w):
    obs=tvd_stat(w); ge=0
    for _ in range(PERMS):
        idx=np.argsort(rng.random(w.shape),axis=1)
        s=np.take_along_axis(w,idx,axis=1)
        if tvd_stat(s)>=obs: ge+=1
    return (1+ge)/(1+PERMS), obs

def gen(delta,src,dst):
    foc=base.copy()
    foc[src]-=delta; foc[dst]+=delta
    w=np.full((NCH,4),-1)
    pres=np.column_stack([rng.random(NCH)<P_FOC]+[rng.random(NCH)<P_REST for _ in range(3)])
    w[:,0]=np.where(pres[:,0],rng.choice(4,NCH,p=foc),-1)
    for j in range(1,4):
        w[:,j]=np.where(pres[:,j],rng.choice(4,NCH,p=base),-1)
    return w

# null reference for TVD size
nulls=[tvd_stat(gen(0,1,3)) for _ in range(2000)]
print("NULL TVD (identical seats): mean %.4f median %.4f 95th %.4f  | observed real = 0.0325"%(np.mean(nulls),np.median(nulls),np.quantile(nulls,.95)))
print("P(null TVD >= 0.0325) = %.3f (real run p = 0.704)"%np.mean(np.array(nulls)>=0.0325))
# type-I check
fp=np.mean([perm_p(gen(0,1,3))[0]<ALPHA for _ in range(REPS)])
print("false-positive rate at delta=0: %.3f"%fp)
for name,src,dst in [("N->L",1,3),("N->R",1,0),("L->S",3,2)]:
    print("direction",name)
    for d in [0.04,0.06,0.08,0.10,0.12,0.15]:
        pw=np.mean([perm_p(gen(d,src,dst))[0]<ALPHA for _ in range(REPS)])
        print("  planted TVD %.2f -> power %.2f"%(d,pw)); sys.stdout.flush()
