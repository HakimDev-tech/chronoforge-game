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
  const validStableIds = (values) => Array.isArray(values)
    && values.length > 0
    && values.every((id) => typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id))
    && new Set(values).size === values.length;
  if (!validStableIds(asset.expectedComponentIds)) errors.push(`${label}: expectedComponentIds must contain unique canonical stable IDs.`);
  if (!validStableIds(asset.expectedPivotIds)) errors.push(`${label}: expectedPivotIds must contain unique canonical stable IDs.`);
  if (validStableIds(asset.expectedComponentIds) && validStableIds(asset.expectedPivotIds)
    && !asset.expectedPivotIds.every((pivotId) => asset.expectedComponentIds.includes(pivotId))) {
    errors.push(`${label}: every expected pivot id must also be declared as a component id.`);
  }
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
    const [glbStat, metadataStat, glbBuffer] = await Promise.all([
      stat(glbPath),
      stat(metadataPath),
      readFile(glbPath),
    ]);
    if (glbStat.size <= 0 || glbStat.size > manifest.defaultBudget.maxFileBytes) errors.push(`${label}: GLB file size exceeds budget or is empty.`);
    if (metadataStat.size <= 0) errors.push(`${label}: metadata sidecar is empty.`);
    let validGlb = glbBuffer.length >= 20
      && glbBuffer.toString('ascii', 0, 4) === 'glTF'
      && glbBuffer.readUInt32LE(4) === 2
      && glbBuffer.readUInt32LE(8) === glbBuffer.length;
    if (validGlb) {
      const jsonChunkLength = glbBuffer.readUInt32LE(12);
      const jsonChunkType = glbBuffer.readUInt32LE(16);
      const jsonChunkEnd = 20 + jsonChunkLength;
      validGlb = jsonChunkType === 0x4e4f534a
        && jsonChunkLength > 0
        && jsonChunkLength % 4 === 0
        && jsonChunkEnd <= glbBuffer.length;
      if (validGlb) {
        try {
          const gltf = JSON.parse(glbBuffer.toString('utf8', 20, jsonChunkEnd).trimEnd());
          validGlb = gltf?.asset?.version === '2.0';
        } catch {
          validGlb = false;
        }
      }
    }
    if (!validGlb) errors.push(`${label}: exported file is not a valid GLB 2.0 container with a valid JSON asset chunk.`);
    const metadata = JSON.parse(await readFile(metadataPath, 'utf8'));
    if (metadata.assetId !== asset.assetId) errors.push(`${label}: metadata assetId mismatch.`);
    if (!Number.isInteger(metadata.triangleCount) || metadata.triangleCount > manifest.defaultBudget.maxTriangles) errors.push(`${label}: triangle budget exceeded or missing.`);
    if (!Number.isInteger(metadata.materialCount) || metadata.materialCount > manifest.defaultBudget.maxMaterials) errors.push(`${label}: material budget exceeded or missing.`);
    if (!Number.isInteger(metadata.textureMaxDimension) || metadata.textureMaxDimension > manifest.defaultBudget.maxTextureDimension) errors.push(`${label}: texture dimension budget exceeded or missing.`);
    if (!Number.isInteger(metadata.textureBytes) || metadata.textureBytes > manifest.defaultBudget.maxTextureBytes) errors.push(`${label}: texture byte budget exceeded or missing.`);
    if (!validStableIds(metadata.componentIds)) errors.push(`${label}: metadata must contain unique canonical componentIds.`);
    if (!validStableIds(metadata.pivotIds)) errors.push(`${label}: metadata must contain unique canonical pivotIds.`);
    if (validStableIds(metadata.componentIds) && validStableIds(metadata.pivotIds)
      && !metadata.pivotIds.every((pivotId) => metadata.componentIds.includes(pivotId))) {
      errors.push(`${label}: every exported pivot id must also be included in componentIds.`);
    }
    const expectedComponents = [...asset.expectedComponentIds].sort();
    const exportedComponents = [...(metadata.componentIds ?? [])].sort();
    if (JSON.stringify(exportedComponents) !== JSON.stringify(expectedComponents)) errors.push(`${label}: exported component ids must exactly match the manifest contract.`);
    const expectedPivots = [...asset.expectedPivotIds].sort();
    const exportedPivots = [...(metadata.pivotIds ?? [])].sort();
    if (JSON.stringify(exportedPivots) !== JSON.stringify(expectedPivots)) errors.push(`${label}: exported pivot ids must exactly match the manifest contract.`);
    if (metadata.source !== asset.provenance.source) errors.push(`${label}: metadata source does not match manifest provenance.`);
    if (metadata.rights !== asset.provenance.rightsStatus) errors.push(`${label}: metadata rights do not match manifest rights status.`);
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
