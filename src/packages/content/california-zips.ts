// src/packages/content/california-zips.ts
import type { ContentDate, OfficialLink } from './types.ts'

type ZipTableMeta = {
  id: 'california-zip-table'
  version: 1
  owner: 'project owner'
  source: string
  link: OfficialLink
  checked: ContentDate
}

/** The table's own source line, link, version, owner and date. Kept apart from the areas so the areas can be dropped from a build that does not read them. */
export const californiaZipMeta: ZipTableMeta = {
  id: 'california-zip-table',
  version: 1,
  owner: 'project owner',
  source:
    'US Census Bureau, 2020 ZCTA to County Relationship File (tab20_zcta520_county20_natl.txt), filtered to California (state FIPS 06). ZCTAs approximate USPS ZIP codes; PO-box-only ZIPs are absent. Areas with codes outside 90001 to 96162 and county entries with a land share of 0.0 are left out.',
  link: {
    id: 'census-zcta-county',
    label: 'US Census Bureau: 2020 ZCTA to County Relationship File',
    url: 'https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt',
  },
  checked: '2026-12-03',
}

const COUNTIES: readonly string[] = [
  'ca-alameda',
  'ca-alpine',
  'ca-amador',
  'ca-butte',
  'ca-calaveras',
  'ca-colusa',
  'ca-contra-costa',
  'ca-del-norte',
  'ca-el-dorado',
  'ca-fresno',
  'ca-glenn',
  'ca-humboldt',
  'ca-imperial',
  'ca-inyo',
  'ca-kern',
  'ca-kings',
  'ca-lake',
  'ca-lassen',
  'ca-los-angeles',
  'ca-madera',
  'ca-marin',
  'ca-mariposa',
  'ca-mendocino',
  'ca-merced',
  'ca-modoc',
  'ca-mono',
  'ca-monterey',
  'ca-napa',
  'ca-nevada',
  'ca-orange',
  'ca-placer',
  'ca-plumas',
  'ca-riverside',
  'ca-sacramento',
  'ca-san-benito',
  'ca-san-bernardino',
  'ca-san-diego',
  'ca-san-francisco',
  'ca-san-joaquin',
  'ca-san-luis-obispo',
  'ca-san-mateo',
  'ca-santa-barbara',
  'ca-santa-clara',
  'ca-santa-cruz',
  'ca-shasta',
  'ca-sierra',
  'ca-siskiyou',
  'ca-solano',
  'ca-sonoma',
  'ca-stanislaus',
  'ca-sutter',
  'ca-tehama',
  'ca-trinity',
  'ca-tulare',
  'ca-tuolumne',
  'ca-ventura',
  'ca-yolo',
  'ca-yuba',
]

/** Lossless delta-run encoding of all 1,802 California ZCTA-to-county entries (largest land share first). */
const PACKED_ZIPS =
  'i:1-8,2-k,2-j,3,4-4,2-9,2,2,4,2,a,5-2,2y,9-3,8-3,8,2,8-3,3,2-4,4-2,5,2-2,3,4,2,2-2,2-2,2,a-4,8-5,2o-5,2o-6,2n-6,x-2,a,a,a,v,2-2,2,4,2-2,2,2,6,8-2,c-4,8,1b-7,2,3-3,7,9,9,4h,5-3,2-2,5,4,4,6,a,2,4,1j,2-6,h,24-8,2,4,2f-3,3,a,5,3-3,4-2,4,5,2-4,5-3,2-3,8,3,4,a,3,3,3,b-3,2-2,5,c,d,1t-2,2-3,2n-2,2-5,2m,4,5,b-3,7-3,7-2,3-3,2,2,4-2,a,2-2,2,3,2-2,4,9-4,9,2,1bf,m,2-2,8-2,6-4,a,s;i.1j:7d,sv,3,4;t:h8-2,1n,14,m-2,1fn-3,2,4,2,2,3-2,2,4-4,2-2,7,9-4,2,2,2-3,3-4,a,2-5,4,5,3-2,2,3,4,2-6,20,2,j-2,2-5,d,2,8-3,2,5-2,2-3,g,4-6,g-2;t.i:hb,7-2,031;i.t:hq,26;1j:10o,14,h,194,2-2,6,2,3,6-3,7,3,2-2,4-4,h,3-4;1j.i:11t-2;z:1b9,7,2,k,7,2,m-4,k,2,co,a,4,b-2,a,2,4-2,g,3-2,2-5,2-5,4-2,3,2,5-2,2-5,2-2,2-4,3,2,2,2,2-2,4-3,3-2,2-2,2,2-3,4,3-2,5-2,2-2,3,3,3-2,2-2,2-2,4,vr,4;z.i:1bh;w:1co,ch,2,7-2,9,3,7,4,2,3-3,c-2,4,2,2,2,6,6,6,12,51,2-6,a,3,b,4,3,4-3,3-2,2,2,2,2,4,2,4,3-2,b-6,3-3,3-2,7c,j,2-3;i.z:1cv,7,hj;10:1gt-2,3-2,4-2,2-5,e-2,2-2,6-2,3,3,2,c-2,e-2,2,n,4-5,3,5-3,3-4,2,7-2,3,e-8,3-4,2-3,4,3,3-4,2,5-3,3,5-b,2-c,2-7,2-3,3-2,5,2,7-2,6,c,6,3;10.c:1jo;10.w:1kc;c:1pq,5,4,2,a,6-3,6,2,7,7,2,6,2;w.c:1pt,1d;z.w:1r9,1b,1d,q;d:1so,1k,5,v8,9,4,4,f,4;w.z:1xp,ab;w.t:1ya;w.10:1z6;10.t:228;15.1j:2bp;15:2d7,y,2,2-2,2-4,6,8m,2,7-2,3-2,e,5,3;1h.f:2gx,21;f:2gy,2,z,6-2,k;e:2gz,2-2,e,2,2,2,e-2,8-3,4,8,5,8,4,3,2,2,e,3-6,2-4,57,4,d-2,4-2,4,3,n,7,k;1h:2h3-2,a-2,2,2,4,8,2,7,3,9-3,2-3,3,2,3-3,5,9,5-2,8n,c,i,e,j,4,3;9.q.y:2h6;f.1h:2h8,i;e.1h:2hb;1j.e:2hl;9:2hu,ab-2,2-2,2-2,4,3,2,3-2,2-2,2,4,6,8,2-3,5,3,2,2,3-2,7,q-6,4-2,a-3,2-4,2,7,3-2;1h.e:2hy;9.f:2i2,bi;e.i:2i3,8t;1j.e.15.13:2ic;15.13:2ie,50,k,4;13:2mh-2,3,2-4,a,2,2,4,2,2-2,9,2-3,3,3-2,c;q.13:2n6,p;q:2nu,cj,4-4,c-2,2-6,4-2,7,3-2,6,3-3,5,2,t6,r;13.e:2o5;p:2pk,5,c,c,5,1z5,q;p.d:2pm;e.z:2po,13;1h.e.d:2pz;i.e:2q8;j.l:2s1,1g;9.j:2s2,3a;j:2s4,a,m-3,5-3,o;j.n:2sa;1h.9:2si,s;n.9.j:2sk;9.j.n:2sm;l.j:2sn;j.9:2sq;1h.9.f:2sv;n:2sz,u,19g,2,9,3,2,7,9-2,6-2,7,h,9,e;9.1h:2t5,d;q.y:316,tu;14:336,3,5,4-2,3-4,4,2,3,7-2,6,g-4,2-2,4,4,6,1c,7l-4;16:33q,2,g-2,2,16-3,2,5w,3-3,jc,6,5-2,6,a,2,3,2,9,4-2,2-2,g,14-4,3-l,2-3,8;14.16:33w;11:35y-4,2-6,2-5,3-4,3,2-6,o,u;16.14:3bj;0.11:3h1;0:3h2,y,2-2,2-2,2-3,6,3,5,6,2,9-4,6-2,e-3,2-6,2-2,5-2,2,29-4,4-2,a;r.1b:3h3;6.0.12:3h5;6:3h6-2,2,2,2,3-6,2,2-2,2,2-2,g-3,4,3,5,2-3,4,3,3,7-2,c-4,5n,2-4;r:3h8,1e-2,3,5,6,3,n;1b:3ha,2,l-3,1e,4-2,2,sp,1q-2;6.0:3he,5e;1c.r:3hf,qp;0.16:3ie;0.6:3if,11,n,2n-2;1b.x:3iz;r.1c:3j2;1b.r:3jj;k:3s5,2-2,k-2,4-2,3,4-5,4-3,2-2,6-2,3,3-3,5-2,2;k.11:3so;1c:3sq-2,5,3,k,3,i,bx,2-3,2,2,3,7,2,9-2,5,3,2-2,2,2,2,2,2,a,3,6-2,8,6,6,5;k.1c:3tk;17:3uz,2-3,3,7-3,m,j,2,2-3,7;y.16:3vj;17.16:3vt;y:3w3,2,u;17.q.16:3x0;12:40i-6,2-4,3,5,7,4,6,3,2,b,5,1a,g,a,6-2,t,a,8m;12.6:40z;4:411-2,2-3,2,4-2,c-5,2-2,2-2,2;1.4.1i:413;1d.4.12:41a;12.4:41g;1i:43d,4-2,h,8,b,i,6,2,3,4,4;l:43e,c,7,d,7;1d:43f,6,6,4,3,2,m-2,3-5,5,4-2,e,4-2;l.1i:43j,26;1d.n:43o,18,k;1i.l:43t;n.1d:43u;1i.1d.l:441;1d.12:44x,o;n.l:455;12.0:45d;0.12:45r;m:46a,5,2,3,7-3,3,5,8,4,5,2,3-2,3,3,2,2,c,6,2,4,2j,2;g:46m-2,3,9,8,8,2,4-2,3,3,3,i,8;1c.m:46p;m.g:47x;b:48t,2,8,3,5,2,3-2,3,8-2,3,5-3,2-3,2-3,3-3,2,2-2,4-3,2;b.1g:49i;1g:49j,10,w,bj,e,h,5,2,4,13,2;7:49n,7,5,5,j;b.m:49y,1b;1g.b:4a8;b.1a:4ac;1a:4ao,ce,9,4,4-2,2,3-3,5,6,7-2,6,3,i-2,8,3;2:4bl,15,n-2,3,6,a,4,a;u.s:4bm,3i;u:4bn-2,r,h,2,8,3,2,e-2,3,k,2,a-3,2,5,e,a-2,i,af-2,2,2-2,2;1k:4bp-3,k,a,g,q,c,4,2-2,26,4h;x:4bs,2,5,6,3,4,a-2,d,3,5,2,8-2,2,7,3,a,1d,f-2,1h,3-m,3,3-3,l;1k.1b:4bw,4,2,24;8:4bx-2,5,4,a-4,f,d,3,5,a,2,p,b-2,5,9,r,as,5;1b.1k:4c4;x.u.1e:4ca;2.8:4cd;x.8:4ce;x.12:4cg,9;2.x:4co;1k.1e.5:4ct;1.2:4cu;1e:4d7,f,2,7p,t,9,2;1e.u:4dg;x.1b:4e2;1l.1e:4e4;x.1e:4i5;1l.3:4jx;1l:4jz,f-2,6,a,q-2,a;19:4k6,q,8,50-3;5:4k8,k,i,5,o,8;a:4k9,7,j,4,8,11;3.1l:4ka,g,b,p;v:4kb,8,b,d,9,f,c-2,10,2b,3,g,7,6;3:4kc-2,9,2-2,9,4,c,4,7,3-2,5,4;1l.19:4ki;s:4l5-2,3,a,g,b,3h;3.1e:4l8;1e.5:4lh;19.s.1l:4lk;a.1f:4ln;5.a:4lu;3.1f:4lx;1l.s:4m1;v.1l:4m5;18:4mp-3,4-2,3,2,3-2,2,9,5,7,7,4,b,3,4,2,2,b,3-2,8;h.o:4mu;h:4mx,1n,15,4-2,3,2,2,2,5,2,2,4;o:4n3,13,1b,3,4,4,3-2;1f:4n9,8,6,k,6,2,b,4,2,a,2;1f.18:4na,11,g;1a.18:4nd;h.18.o:4o8;1g.1f.18:4os;v.19.h:4pl;o.h:4pq;19.v:4py;1:4q0;o.1a:4qe;h.v:4qh;8.u:4qm;s.u:4r5'

function unpackZips(counties: readonly string[], encoded: string): Readonly<Record<string, readonly string[]>> {
  const out: Record<string, readonly string[]> = {}
  for (const group of encoded.split(';')) {
    const colon = group.indexOf(':')
    const list = group
      .slice(0, colon)
      .split('.')
      .map((index) => counties[Number.parseInt(index, 36)] ?? '')
    let cur = 90000
    for (const token of group.slice(colon + 1).split(',')) {
      const dash = token.indexOf('-')
      const delta = Number.parseInt(dash === -1 ? token : token.slice(0, dash), 36)
      const count = dash === -1 ? 1 : Number.parseInt(token.slice(dash + 1), 36)
      cur += delta
      for (let offset = 0; offset < count; offset += 1) {
        out[String(cur + offset)] = list
      }
      cur += count - 1
    }
  }
  return out
}

const zipAreas: Readonly<Record<string, readonly string[]>> = /* @__PURE__ */ unpackZips(COUNTIES, PACKED_ZIPS)

export const californiaZipTable: ZipTableMeta & { zips: Readonly<Record<string, readonly string[]>> } = {
  ...californiaZipMeta,
  zips: zipAreas,
}
