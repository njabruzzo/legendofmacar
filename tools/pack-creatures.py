"""Pack Quaternius GLB skin data for the browser. Run with the source GLB folder.
Python dependencies: numpy and scipy. See src/first-person/README.md for credits.
"""
from pathlib import Path
import base64, json, struct, sys
import numpy as np
from scipy.spatial.transform import Rotation, Slerp

def pack(model):
    data = (Path(sys.argv[1]) / (model+'.glb')).read_bytes()
    end = 20 + struct.unpack_from('<I', data, 12)[0]
    doc = json.loads(data[20:end])
    def read(i):
        a = doc['accessors'][i]
        view = doc['bufferViews'][a['bufferView']]
        assert 'byteStride' not in view and 'sparse' not in a
        pos = end + 8 + view.get('byteOffset',0) + a.get('byteOffset',0)
        kind = {5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
        n = {'SCALAR':1,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']]
        return np.frombuffer(data,kind,a['count']*n,pos).reshape(-1,n)
    skin = doc['skins'][0]
    inv = read(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    nodes = doc['nodes']
    parents = {c:i for i,n in enumerate(nodes) for c in n.get('children',[])}
    head = next(i for i,n in enumerate(nodes) if n['name']=='Head')
    verts,faces = [],[]
    for prim in doc['meshes'][0]['primitives']:
        points,joints,weights = [read(prim['attributes'][key]) for key in ['POSITION','JOINTS_0','WEIGHTS_0']]
        triangles = read(prim['indices']).reshape(-1,3).astype(int) + len(verts)
        faces.extend([[a,b,c,prim['material']] for a,b,c in triangles])
        verts.extend(np.column_stack([points,joints,weights]))
    unique,index = np.unique(np.round(verts,6),axis=0,return_inverse=True)
    faces = np.array(faces)
    faces[:,:3] = index[faces[:,:3]]
    joints = unique[:,3:7].astype(int)
    weights = unique[:,7:11]
    weights /= weights.sum(axis=1,keepdims=True)
    used = np.unique(joints[weights>0])
    mapped = np.searchsorted(used,joints)
    mapped[weights==0]=0
    seq = []
    clips = {}
    for anim in doc['animations']:
        name = anim['name'].split('|')[-1].replace(model+'_','')
        if name not in ('Idle','Attack','Walk','Death','Gallop','Run','Idle_HitReact_Left'): continue
        if name=='Idle_HitReact_Left': name='Flinch'
        if name=='Gallop': name='Run'
        duration = max(read(s['input'])[-1,0] for s in anim['samplers'])
        nframe = 1+int(np.ceil(duration*(8 if name=='Idle' else 20)))
        times = np.linspace(0,duration,nframe)
        channels = {}
        for c in anim['channels']:
            s = anim['samplers'][c['sampler']]
            k,node = c['target']['path'], c['target']['node']
            ts,values = read(s['input']).flatten(),read(s['output'])
            if len(ts)==1: sample = np.repeat(values,nframe,axis=0)
            elif k=='rotation': sample=Slerp(ts,Rotation.from_quat(values))(np.clip(times,ts[0],ts[-1])).as_quat()
            else: sample=np.array([np.interp(times,ts,x) for x in values.T]).T
            channels[node,k]=sample
        cache = {}
        def world(i):
            if i in cache: return cache[i]
            node = nodes[i]
            def get(k,default):
                return channels.get((i,k),np.repeat([node.get(k,default)],nframe,axis=0))
            m=np.zeros((nframe,4,4))
            m[:,:3,:3]=Rotation.from_quat(get('rotation',[0,0,0,1])).as_matrix()*get('scale',[1,1,1])[:,None,:]
            m[:,:3,3]=get('translation',[0,0,0])
            m[:,3,3]=1
            cache[i] = world(parents[i]) @ m if i in parents else m
            return cache[i]
        transforms = np.stack([world(skin['joints'][i]) for i in used],axis=1) @ inv[used]
        clips[name]=[len(seq),nframe,round(float(duration),4)]
        seq.extend(transforms[:,:,:3,:])
        if name=='Idle': headpoint=world(head)[0,:3,3]
    seq=np.array(seq)
    # Model space x lateral, y up, z forward. Retain all four bone influences.
    def posed(i):
        xyz=np.column_stack([unique[:,:3],np.ones(len(unique))])
        return np.einsum('njab,nb,nj->na',seq[i][mapped],xyz,weights)
    base = posed(clips['Idle'][0])
    lo,hi=base.min(0),base.max(0)
    print(model,len(unique),len(used),len(faces),'bounds',lo.round(3),hi.round(3),'head',headpoint.round(3))
    origin=(lo+hi)/2
    origin[1]=lo[1]
    unit=hi[1]-lo[1]
    first,n,duration=clips['Attack']
    reaches=np.array([posed(i)[:,2].max() for i in range(first,first+n)])
    print('reach',reaches.round(2))
    print('death y range',np.ptp(posed(clips['Death'][0]+clips['Death'][1]-1)[:,1])/unit)
    if model in ('Rat','Wolf'):
        # Attach raised sockets, irises and
        # catchlights to its animated head so they read in dim torch light.
        joint = int(np.where(used==skin['joints'].index(head))[0][0])
        bind = np.linalg.inv(np.vstack([seq[clips['Idle'][0],joint],[0,0,0,1]]))
        eyes=[(2,.046,.124,.632,1.253),(3,.03,.141,.637,1.270),(4,.011,.155,.65,1.29)] if model=='Rat' else [
            (4,.022,.087,.836,.805),(5,.013,.096,.838,.816),(6,.005,.100,.843,.826)]
        for side in (-1,1):
            for mat_id,r,x,y,z in eyes:
                start=len(unique)
                pts=[]
                cells=[]
                for row,lat in enumerate(np.linspace(0,np.pi,7)):
                    for col,lon in enumerate(np.arange(10)*np.pi/5):
                        pts.append([side*x+r*np.cos(lon)*np.sin(lat),y+r*np.cos(lat),z+r*np.sin(lon)*np.sin(lat)])
                        if row:
                            a=start+(row-1)*10+col
                            b=start+(row-1)*10+(col+1)%10
                            if row!=1: cells.append([a,b,a+10,mat_id])
                            if row!=6: cells.append([a+10,b,b+10,mat_id])
                pts=np.array(pts)
                if model=='Wolf':
                    pts[:,1]=y+.60*(pts[:,1]-y)+.40*(side*pts[:,0]-x)
                pts=pts*unit+origin
                local=pts@bind[:3,:3].T+bind[:3,3]
                base=np.vstack([base,pts])
                unique=np.vstack([unique,np.pad(local,((0,0),(0,8)))])
                weights=np.vstack([weights,np.tile([1.,0,0,0],(len(pts),1))])
                mapped=np.vstack([mapped,np.tile([joint,0,0,0],(len(pts),1))])
                faces=np.vstack([faces,cells])
    rest=(base-origin)/unit
    seq[:,:,:,3]-=origin
    seq/=unit
    scale=np.max(abs(seq),axis=(0,1,2))/32760
    mat=np.rint(seq/scale).astype('<i2')
    def encode(arr):return base64.b64encode(arr.tobytes()).decode()
    return dict(count=len(used),rest=encode(np.rint(rest*16000).astype("<i2")),clips=clips,xyz=encode(unique[:,:3].astype('<f4')),
        joints=encode(mapped.astype('u1')),weights=encode(np.rint(weights*255).astype('u1')),
        faces=encode(faces.astype('<u2')),matrices=encode(mat),scale=scale.tolist())
if __name__=='__main__':
    for name in ['Rat','Spider','Wolf']:
        obj=pack(name)
        dest=Path(__file__).resolve().parents[1]/'src/first-person'/('Skin'+name+'.js')
        dest.write_text('/* Quaternius CC0. Generated by tools/pack-creatures.py */\n(globalThis.MacarSkins??={}).'+name+'='+json.dumps(obj,separators=(',',':'))+';\n')
