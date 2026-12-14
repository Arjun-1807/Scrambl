import * as C from "../src/cube/cube.ts";
const eq=(a:C.State,b:C.State)=>a.every((v,i)=>v===b[i]);
const S=C.solved();
const pow=(alg:string,n:number)=>{let s=S;for(let i=0;i<n;i++)s=C.applyAlg(s,alg);return s;};
console.log("T-perm^2", eq(pow("R U R' U' R' F R2 U' R' U' R U R' F'",2),S));
console.log("sexy^6", eq(pow("R U R' U'",6),S), "sexy^3", eq(pow("R U R' U'",3),S));
console.log("r = R M'", eq(C.applyAlg(S,"r"),C.applyAlg(S,"R M'")));
console.log("x = R M' L'", eq(C.applyAlg(S,"x"),C.applyAlg(S,"R M' L'")));
console.log("y = U E' D'", eq(C.applyAlg(S,"y"),C.applyAlg(S,"U E' D'")));
console.log("z = F S B'", eq(C.applyAlg(S,"z"),C.applyAlg(S,"F S B'")));
console.log("comm", C.expandAlg("[R U R', D]").join(" "), "|", C.expandAlg("[R: U]").join(" "), "|", C.expandAlg("(R U R' U')2").join(" "));
// cubie roundtrip
const st=C.applyAlg(S,"R U F' L2 D B' R2 U'");
console.log("roundtrip", eq(C.fromCubie(C.toCubie(st)),st));
// cubie multiply consistency
let c=C.toCubie(S); for(const m of ["R","U","F'","L2","D","B'","R2","U'"]) c=C.cubieMultiply(c,C.CUBIE_MOVES[C.FACE_MOVES.indexOf(m)]);
console.log("cubie mult", JSON.stringify(c)===JSON.stringify(C.toCubie(st)));
console.log("U move cubie", JSON.stringify(C.CUBIE_MOVES[0]));
console.log("R move cubie", JSON.stringify(C.CUBIE_MOVES[3]));
console.log("F move cubie", JSON.stringify(C.CUBIE_MOVES[6]));
// U face after R: U3,U6,U9 should become F colors
const r=C.applyAlg(S,"R"); console.log("after R, U col2 colors", [2,5,8].map(i=>C.colorOf(r[i])), "expect 2 (F)");
const u=C.applyAlg(S,"U"); console.log("after U, F top row colors", [18,19,20].map(i=>C.colorOf(u[i])), "expect 1 (R)");
