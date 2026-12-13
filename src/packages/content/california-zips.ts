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
  '18:1-8,2-k,2-j,3,4-4,2-9,2,2,4,2,a,5-2,2y,9-3,8-3,8,2,8-3,3,2-4,4-2,5,2-2,3,4,2,2-2,2-2,2,a-4,8-5,2o-5,2o-6,2n-6,x-2,a,a,a,v,2-2,2,4,2-2,2,2,6,8-2,c-4,8,1b-7,2,3-3,7,9,9,4h,5-3,2-2,5,4,4,6,a,2,4,1j,2-6,h,24-8,2,4,2f-3,3,a,5,3-3,4-2,4,5,2-4,5-3,2-3,8,3,4,a,3,3,3,b-3,2-2,5,c,d,1t-2,2-3,2n-2,2-5,2m,4,5,b-3,7-3,7-2,3-3,2,2,4-2,a,2-2,2,3,2-2,4,9-4,9,2,1bf,m,2-2,8-2,6-4,a,s;18.55:7d,sv,3,4;29:h8-2,1n,14,m-2,1fn-3,2,4,2,2,3-2,2,4-4,2-2,7,9-4,2,2,2-3,3-4,a,2-5,4,5,3-2,2,3,4,2-6,20,2,j-2,2-5,d,2,8-3,2,5-2,2-3,g,4-6,g-2;29.18:hb,7-2,31;18.29:hq,26;55:10o,14,h,194,2-2,6,2,3,6-3,7,3,2-2,4-4,h,3-4;55.18:11t-2;35:1b9,7,2,k,7,2,m-4,k,2,co,a,4,b-2,a,2,4-2,g,3-2,2-5,2-5,4-2,3,2,5-2,2-5,2-2,2-4,3,2,2,2,2-2,4-3,3-2,2-2,2,2-3,4,3-2,5-2,2-2,3,3,3-2,2-2,2-2,4,vr,4;35.18:1bh;32:1co,ch,2,7-2,9,3,7,4,2,3-3,c-2,4,2,2,2,6,6,6,12,51,2-6,a,3,b,4,3,4-3,3-2,2,2,2,2,4,2,4,3-2,b-6,3-3,3-2,7c,j,2-3;18.35:1cv,7,hj;36:1gt-2,3-2,4-2,2-5,e-2,2-2,6-2,3,3,2,c-2,e-2,2,n,4-5,3,5-3,3-4,2,7-2,3,e-8,3-4,2-3,4,3,3-4,2,5-3,3,5-b,2-c,2-7,2-3,3-2,5,2,7-2,6,c,6,3;36.12:1jo;36.32:1kc;12:1pq,5,4,2,a,6-3,6,2,7,7,2,6,2;32.12:1pt,1d;35.32:1r9,1b,1d,q;13:1so,1k,5,v8,9,4,4,f,4;32.35:1xp,ab;32.29:1ya;32.36:1z6;36.29:228;41.55:2bp;41:2d7,y,2,2-2,2-4,6,8m,2,7-2,3-2,e,5,3;53.15:2gx,21;15:2gy,2,z,6-2,k;14:2gz,2-2,e,2,2,2,e-2,8-3,4,8,5,8,4,3,2,2,e,3-6,2-4,57,4,d-2,4-2,4,3,n,7,k;53:2h3-2,a-2,2,2,4,8,2,7,3,9-3,2-3,3,2,3-3,5,9,5-2,8n,c,i,e,j,4,3;9.26.34:2h6;15.53:2h8,i;14.53:2hb;55.14:2hl;9:2hu,ab-2,2-2,2-2,4,3,2,3-2,2-2,2,4,6,8,2-3,5,3,2,2,3-2,7,q-6,4-2,a-3,2-4,2,7,3-2;53.14:2hy;9.15:2i2,bi;14.18:2i3,8t;55.14.41.39:2ic;41.39:2ie,50,k,4;39:2mh-2,3,2-4,a,2,2,4,2,2-2,9,2-3,3,3-2,c;26.39:2n6,p;26:2nu,cj,4-4,c-2,2-6,4-2,7,3-2,6,3-3,5,2,t6,r;39.14:2o5;25:2pk,5,c,c,5,1z5,q;25.13:2pm;14.35:2po,13;53.14.13:2pz;18.14:2q8;19.21:2s1,1g;9.19:2s2,3a;19:2s4,a,m-3,5-3,o;19.23:2sa;53.9:2si,s;23.9.19:2sk;9.19.23:2sm;21.19:2sn;19.9:2sq;53.9.15:2sv;23:2sz,u,19g,2,9,3,2,7,9-2,6-2,7,h,9,e;9.53:2t5,d;26.34:316,tu;40:336,3,5,4-2,3-4,4,2,3,7-2,6,g-4,2-2,4,4,6,1c,7l-4;42:33q,2,g-2,2,16-3,2,5w,3-3,jc,6,5-2,6,a,2,3,2,9,4-2,2-2,g,14-4,3-l,2-3,8;40.42:33w;37:35y-4,2-6,2-5,3-4,3,2-6,o,u;42.40:3bj;0.37:3h1;0:3h2,y,2-2,2-2,2-3,6,3,5,6,2,9-4,6-2,e-3,2-6,2-2,5-2,2,29-4,4-2,a;27.47:3h3;6.0.38:3h5;6:3h6-2,2,2,2,3-6,2,2-2,2,2-2,g-3,4,3,5,2-3,4,3,3,7-2,c-4,5n,2-4;27:3h8,1e-2,3,5,6,3,n;47:3ha,2,l-3,1e,4-2,2,sp,1q-2;6.0:3he,5e;48.27:3hf,qp;0.42:3ie;0.6:3if,11,n,2n-2;47.33:3iz;27.48:3j2;47.27:3jj;20:3s5,2-2,k-2,4-2,3,4-5,4-3,2-2,6-2,3,3-3,5-2,2;20.37:3so;48:3sq-2,5,3,k,3,i,bx,2-3,2,2,3,7,2,9-2,5,3,2-2,2,2,2,2,2,a,3,6-2,8,6,6,5;20.48:3tk;43:3uz,2-3,3,7-3,m,j,2,2-3,7;34.42:3vj;43.42:3vt;34:3w3,2,u;43.26.42:3x0;38:40i-6,2-4,3,5,7,4,6,3,2,b,5,1a,g,a,6-2,t,a,8m;38.6:40z;4:411-2,2-3,2,4-2,c-5,2-2,2-2,2;1.4.54:413;49.4.38:41a;38.4:41g;54:43d,4-2,h,8,b,i,6,2,3,4,4;21:43e,c,7,d,7;49:43f,6,6,4,3,2,m-2,3-5,5,4-2,e,4-2;21.54:43j,26;49.23:43o,18,k;54.21:43t;23.49:43u;54.49.21:441;49.38:44x,o;23.21:455;38.0:45d;0.38:45r;22:46a,5,2,3,7-3,3,5,8,4,5,2,3-2,3,3,2,2,c,6,2,4,2j,2;16:46m-2,3,9,8,8,2,4-2,3,3,3,i,8;48.22:46p;22.16:47x;11:48t,2,8,3,5,2,3-2,3,8-2,3,5-3,2-3,2-3,3-3,2,2-2,4-3,2;11.52:49i;52:49j,10,w,bj,e,h,5,2,4,13,2;7:49n,7,5,5,j;11.22:49y,1b;52.11:4a8;11.46:4ac;46:4ao,ce,9,4,4-2,2,3-3,5,6,7-2,6,3,i-2,8,3;2:4bl,15,n-2,3,6,a,4,a;30.28:4bm,3i;30:4bn-2,r,h,2,8,3,2,e-2,3,k,2,a-3,2,5,e,a-2,i,af-2,2,2-2,2;56:4bp-3,k,a,g,q,c,4,2-2,26,4h;33:4bs,2,5,6,3,4,a-2,d,3,5,2,8-2,2,7,3,a,1d,f-2,1h,3-m,3,3-3,l;56.47:4bw,4,2,24;8:4bx-2,5,4,a-4,f,d,3,5,a,2,p,b-2,5,9,r,as,5;47.56:4c4;33.30.50:4ca;2.8:4cd;33.8:4ce;33.38:4cg,9;2.33:4co;56.50.5:4ct;1.2:4cu;50:4d7,f,2,7p,t,9,2;50.30:4dg;33.47:4e2;57.50:4e4;33.50:4i5;57.3:4jx;57:4jz,f-2,6,a,q-2,a;45:4k6,q,8,50-3;5:4k8,k,i,5,o,8;10:4k9,7,j,4,8,11;3.57:4ka,g,b,p;31:4kb,8,b,d,9,f,c-2,10,2b,3,g,7,6;3:4kc-2,9,2-2,9,4,c,4,7,3-2,5,4;57.45:4ki;28:4l5-2,3,a,g,b,3h;3.50:4l8;50.5:4lh;45.28.57:4lk;10.51:4ln;5.10:4lu;3.51:4lx;57.28:4m1;31.57:4m5;44:4mp-3,4-2,3,2,3-2,2,9,5,7,7,4,b,3,4,2,2,b,3-2,8;17.24:4mu;17:4mx,1n,15,4-2,3,2,2,2,5,2,2,4;24:4n3,13,1b,3,4,4,3-2;51:4n9,8,6,k,6,2,b,4,2,a,2;51.44:4na,11,g;46.44:4nd;17.44.24:4o8;52.51.44:4os;31.45.17:4pl;24.17:4pq;45.31:4py;1:4q0;24.46:4qe;17.31:4qh;8.30:4qm;28.30:4r5'

function unpackZips(counties: readonly string[], encoded: string): Readonly<Record<string, readonly string[]>> {
  const out: Record<string, readonly string[]> = {}
  for (const group of encoded.split(';')) {
    const colon = group.indexOf(':')
    const list = group
      .slice(0, colon)
      .split('.')
      .map((index) => counties[Number(index)] ?? '')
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
