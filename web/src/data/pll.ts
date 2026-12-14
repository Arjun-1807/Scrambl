// PLL: 21 cases. First alg is the default; users can pick or add their own.
export const PLL: { id: string; name: string; group: string; algs: string[] }[] = [
  { id: "Aa", name: "Aa", group: "Adjacent corner swap", algs: ["x R' U R' D2 R U' R' D2 R2 x'", "x L2 D2 L' U' L D2 L' U L' x'"] },
  { id: "Ab", name: "Ab", group: "Adjacent corner swap", algs: ["x R2 D2 R U R' D2 R U' R x'"] },
  { id: "F", name: "F", group: "Adjacent corner swap", algs: ["R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R"] },
  { id: "Ga", name: "Ga", group: "G perms", algs: ["R2 U R' U R' U' R U' R2 U' D R' U R D'"] },
  { id: "Gb", name: "Gb", group: "G perms", algs: ["R' U' R U D' R2 U R' U R U' R U' R2 D"] },
  { id: "Gc", name: "Gc", group: "G perms", algs: ["R2 U' R U' R U R' U R2 U D' R U' R' D"] },
  { id: "Gd", name: "Gd", group: "G perms", algs: ["R U R' U' D R2 U' R U' R' U R' U R2 D'"] },
  { id: "Ja", name: "Ja", group: "Adjacent corner swap", algs: ["x R2 F R F' R U2 r' U r U2 x'", "R' U L' U2 R U' R' U2 R L"] },
  { id: "Jb", name: "Jb", group: "Adjacent corner swap", algs: ["R U R' F' R U R' U' R' F R2 U' R'"] },
  { id: "Ra", name: "Ra", group: "Adjacent corner swap", algs: ["R U' R' U' R U R D R' U' R D' R' U2 R'"] },
  { id: "Rb", name: "Rb", group: "Adjacent corner swap", algs: ["R2 F R U R U' R' F' R U2 R' U2 R"] },
  { id: "T", name: "T", group: "Adjacent corner swap", algs: ["R U R' U' R' F R2 U' R' U' R U R' F'"] },
  { id: "E", name: "E", group: "Diagonal corner swap", algs: ["x' R U' R' D R U R' D' R U R' D R U' R' D' x"] },
  { id: "Na", name: "Na", group: "Diagonal corner swap", algs: ["R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'"] },
  { id: "Nb", name: "Nb", group: "Diagonal corner swap", algs: ["R' U R U' R' F' U' F R U R' F R' F' R U' R"] },
  { id: "V", name: "V", group: "Diagonal corner swap", algs: ["R' U R' U' y R' F' R2 U' R' U R' F R F"] },
  { id: "Y", name: "Y", group: "Diagonal corner swap", algs: ["F R U' R' U' R U R' F' R U R' U' R' F R F'"] },
  { id: "H", name: "H", group: "Edges only", algs: ["M2 U M2 U2 M2 U M2"] },
  { id: "Ua", name: "Ua", group: "Edges only", algs: ["M2 U M U2 M' U M2", "R U' R U R U R U' R' U' R2"] },
  { id: "Ub", name: "Ub", group: "Edges only", algs: ["M2 U' M U2 M' U' M2", "R2 U R U R' U' R' U' R' U R'"] },
  { id: "Z", name: "Z", group: "Edges only", algs: ["M' U M2 U M2 U M' U2 M2"] },
];

/** 2-look PLL subset (6 algs): corner perms A, E? beginners use Aa/Y/T for corners, then U/H/Z for edges. */
export const PLL_2LOOK = ["Aa", "T", "Y", "Ua", "Ub", "H", "Z"];
