import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import validator from 'gltf-validator';
import { PROCEDURAL_BONE_ALIASES, UAL_TO_ROCKETBOX_BONES } from '../src/actors.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modelRoot = path.join(root, 'public', 'models');
const errors = [];
let warningCount = 0;
const normalizeThreeName = (name) => name.replace(/\s/g, '_').replace(/[\[\].:/]/g, '');

function fail(message) { errors.push(message); console.error(`FAIL ${message}`); }
function pass(message) { console.log(`PASS ${message}`); }

async function filesBelow(directory) {
  let entries;
  try { entries = await readdir(directory, { withFileTypes: true }); }
  catch { return []; }
  const files = [];
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await filesBelow(full));
    else if (/\.gl(?:b|tf)$/i.test(entry.name)) files.push(full);
  }
  return files;
}

function glbJson(buffer) {
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw new Error('not a GLB file');
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const size = buffer.readUInt32LE(offset);
    const type = buffer.readUInt32LE(offset + 4);
    offset += 8;
    if (type === 0x4e4f534a) return JSON.parse(buffer.toString('utf8', offset, offset + size).replace(/\0+$/g, '').trim());
    offset += size;
  }
  throw new Error('GLB JSON chunk is missing');
}

const files = await filesBelow(modelRoot);
if (!files.length) fail('No bundled glTF/GLB assets found under public/models.');
for (const file of files) {
  const relative = path.relative(root, file).replaceAll(path.sep, '/');
  try {
    const bytes = await readFile(file);
    const options = {
      uri: relative,
      maxIssues: 1000,
      externalResourceFunction: async (uri) => {
        const resourcePath = path.resolve(path.dirname(file), decodeURIComponent(uri.split('?')[0]));
        if (!resourcePath.startsWith(modelRoot + path.sep)) throw new Error(`resource escapes model directory: ${uri}`);
        return new Uint8Array(await readFile(resourcePath));
      }
    };
    const report = file.toLowerCase().endsWith('.glb')
      ? await validator.validateBytes(new Uint8Array(bytes), options)
      : await validator.validateString(await readFile(file, 'utf8'), options);
    const issueList = report.issues?.messages || [];
    const modelErrors = issueList.filter((issue) => issue.severity === 0);
    warningCount += issueList.filter((issue) => issue.severity === 1).length;
    if (modelErrors.length) fail(`${relative}: ${modelErrors.map((issue) => issue.code).join(', ')}`);
    else {
      const info = report.info || {};
      const drawCalls = info.drawCallCount || 0;
      if (!drawCalls) fail(`${relative}: contains no renderable mesh primitives.`);
      else pass(`${relative}: glTF valid (${drawCalls} draw calls, ${info.totalTriangleCount || 0} triangles, ${info.animationCount || 0} clips).`);
    }
  } catch (error) {
    fail(`${relative}: validator could not read asset (${error.message}).`);
  }
}

const malePath = path.join(modelRoot, 'characters', 'rocketbox', 'Military_Male_01.low.glb');
const animationPath = path.join(modelRoot, 'characters', 'rocketbox', 'ual', 'Animation Library[Standard]', 'Godot', 'AnimationLibrary_Godot_Standard.glb');
try {
  const male = glbJson(await readFile(malePath));
  const animation = glbJson(await readFile(animationPath));
  const targetNames = new Set((male.nodes || []).map((node) => node.name).filter(Boolean));
  const sourceNames = new Set((animation.nodes || []).map((node) => node.name).filter(Boolean));
  const requiredControls = ['UpperLeg.L', 'UpperLeg.R', 'LowerLeg.L', 'LowerLeg.R', 'Foot.L', 'Foot.R', 'UpperArm.L', 'UpperArm.R', 'LowerArm.L', 'LowerArm.R', 'Hand.R'];
  for (const control of requiredControls) {
    const target = (PROCEDURAL_BONE_ALIASES[control] || []).find((name) => targetNames.has(name));
    if (!target) fail(`Male operator rig is missing target bone for ${control}: ${(PROCEDURAL_BONE_ALIASES[control] || []).join(' or ')}.`);
    else pass(`Male operator ${control} resolves to ${target}.`);
  }
  for (const [targetName, sourceName] of Object.entries(UAL_TO_ROCKETBOX_BONES)) {
    if (![...targetNames].some((name) => normalizeThreeName(name) === normalizeThreeName(targetName))) fail(`Retarget target bone is absent: ${targetName}.`);
    if (![...sourceNames].some((name) => normalizeThreeName(name) === normalizeThreeName(sourceName))) fail(`Retarget source bone is absent: ${sourceName}.`);
  }
  const clips = animation.animations || [];
  for (const clipName of ['Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop']) {
    const clip = clips.find((item) => item.name === clipName);
    if (!clip) { fail(`Animation bank is missing ${clipName}.`); continue; }
    const tracked = new Set((clip.channels || []).map((channel) => animation.nodes?.[channel.target?.node]?.name).filter(Boolean));
    for (const joint of ['DEF-thigh.L', 'DEF-thigh.R', 'DEF-shin.L', 'DEF-shin.R', 'DEF-upper_arm.L', 'DEF-upper_arm.R']) {
      if (!tracked.has(joint)) fail(`${clipName} does not animate ${joint}; leg/arm motion would remain static.`);
    }
    pass(`${clipName} animates both thighs, shins, and upper arms (${tracked.size} tracked nodes).`);
  }
  pass(`Character rig and retarget table checked (${Object.keys(UAL_TO_ROCKETBOX_BONES).length} retarget pairs).`);
} catch (error) {
  fail(`Character rig semantic validation failed: ${error.message}.`);
}

console.log(`Validated ${files.length} model files; ${warningCount} glTF warning(s). Warnings are reported by Khronos and do not fail this gate.`);
if (errors.length) {
  console.error(`FAIL ${errors.length} art asset issue(s).`);
  process.exitCode = 1;
} else pass('Bundled model structure and character locomotion contracts are valid.');
