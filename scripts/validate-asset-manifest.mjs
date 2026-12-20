import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const manifestPath = path.resolve('assets/manifest.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
const errors = [];
const ids = new Set();

if (manifest.schemaVersion !== 1) errors.push('Unsupported asset manifest schemaVersion.');
if (!Array.isArray(manifest.assets) || manifest.assets.length === 0) errors.push('Manifest must contain at least one asset.');

for (const [index, asset] of (manifest.assets ?? []).entries()) {
  const label = `assets[${index}]`;
  if (!/^[a-z][a-z0-9-]*$/.test(asset.assetId ?? '')) errors.push(`${label}: invalid assetId.`);
  if (ids.has(asset.assetId)) errors.push(`${label}: duplicate assetId "${asset.assetId}".`);
  ids.add(asset.assetId);
  if (!['planned', 'authored', 'approved'].includes(asset.status)) errors.push(`${label}: invalid status.`);
  if (!Array.isArray(asset.expectedPivotIds) || asset.expectedPivotIds.length === 0) errors.push(`${label}: at least one expected pivot id is required.`);
  if (new Set(asset.expectedPivotIds ?? []).size !== (asset.expectedPivotIds ?? []).length) errors.push(`${label}: duplicate expected pivot id.`);
  if (asset.provenance?.source !== 'original-authored' || !asset.provenance?.creator) errors.push(`${label}: provenance must identify original authorship and creator.`);

  if (asset.status === 'planned') {
    if (asset.glb !== null || asset.metadataFile !== null) errors.push(`${label}: planned assets must not claim an exported GLB or metadata file.`);
    if (asset.provenance.rightsStatus !== 'pending-authorship') errors.push(`${label}: planned asset rights must remain pending-authorship.`);
    continue;
  }

  if (asset.provenance.rightsStatus !== 'project-owned' || !asset.glb || !asset.metadataFile) {
    errors.push(`${label}: authored assets require project-owned rights, a GLB and metadata sidecar.`);
    continue;
  }

  const glbPath = path.resolve(asset.glb);
  const metadataPath = path.resolve(asset.metadataFile);
  if (!glbPath.startsWith(path.resolve('assets') + path.sep) || !metadataPath.startsWith(path.resolve('assets') + path.sep)) {
    errors.push(`${label}: asset paths must remain inside assets/.`);
    continue;
  }

  try {
    const [glbStat, metadataStat] = await Promise.all([stat(glbPath), stat(metadataPath)]);
    if (glbStat.size <= 0 || glbStat.size > manifest.defaultBudget.maxFileBytes) errors.push(`${label}: GLB file size exceeds budget or is empty.`);
    if (metadataStat.size <= 0) errors.push(`${label}: metadata sidecar is empty.`);
    const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
    if (metadata.assetId !== asset.assetId) errors.push(`${label}: metadata assetId mismatch.`);
    if (!Number.isInteger(metadata.triangleCount) || metadata.triangleCount > manifest.defaultBudget.maxTriangles) errors.push(`${label}: triangle budget exceeded or missing.`);
    if (!Number.isInteger(metadata.materialCount) || metadata.materialCount > manifest.defaultBudget.maxMaterials) errors.push(`${label}: material budget exceeded or missing.`);
    if (!Number.isInteger(metadata.textureMaxDimension) || metadata.textureMaxDimension > manifest.defaultBudget.maxTextureDimension) errors.push(`${label}: texture dimension budget exceeded or missing.`);
    if (!Number.isInteger(metadata.textureBytes) || metadata.textureBytes > manifest.defaultBudget.maxTextureBytes) errors.push(`${label}: texture byte budget exceeded or missing.`);
    if (!Array.isArray(metadata.pivotIds) || asset.expectedPivotIds.some((id) => !metadata.pivotIds.includes(id))) errors.push(`${label}: required pivot ids are missing from metadata.`);
    if (metadata.fileBytes !== glbStat.size) errors.push(`${label}: metadata fileBytes does not match the exported GLB.`);
  } catch (error) {
    errors.push(`${label}: unable to read exported asset/metadata (${error.message}).`);
  }
}

if (errors.length) {
  console.error('Asset manifest validation failed:\n' + errors.map((error) => `- ${error}`).join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Asset manifest valid: ${manifest.assets.length} hero assets registered (${manifest.assets.filter((asset) => asset.status === 'planned').length} planned, ${manifest.assets.filter((asset) => asset.status !== 'planned').length} exported).`);
}
