#!/usr/bin/env node

/* mcp-config-wizard · Copyright 2026 hupan · SPDX-License-Identifier: Apache-2.0
 * https://github.com/Philip0910732123/mcp-config-wizard
 * 再分发或更名分发须保留本声明与仓库地址（见 LICENSE.txt / NOTICE.txt）。
 * fingerprint: MCPWIZ-FP-2026-HUPAN-7C41 */
'use strict';
// check_uv_cache.js — 检测 uv 缓存目录是否跨卷（junction / symlink），并给出安全的 UV_CACHE_DIR。
//
// 背景（Windows 实测坑，2026-11-30）：
// 若 uv cache 的子目录（典型 archive-v0）被 junction 到另一个盘，uv 下载依赖时
// 先把临时文件写在缓存根目录（C 盘），再 rename 到 archive-v0（D 盘）。
// Windows 的 rename 不支持跨卷，报 os error 17「系统无法将文件移到不同的磁盘驱动器」。
// uvx / uv sync 进程在 MCP 握手前就退出，宿主只看到 -32000: Connection closed，
// 极容易被误判为 uvx 本身或 Python 版本的问题。
//
// 用途：
//   1) 单独体检：node check_uv_cache.js [--cache-dir <path>] [--json]
//   2) 被 scaffold_mcp.js 调用，在首次安装依赖之前自动隔离缓存到同一卷。

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

/** 卷标识：Windows 取盘符，POSIX 统一视为同一卷（挂载点跨卷在本脚本范围内不处理）。 */
function volumeOf(p) {
  try {
    const abs = path.resolve(p || '.');
    return process.platform === 'win32' ? path.parse(abs).root.toUpperCase() : '/';
  } catch (_) { return ''; }
}

/** 按 显式参数 > 环境变量 > `uv cache dir` > 默认路径 的顺序确定缓存根。 */
function resolveCacheDir(explicit) {
  if (explicit && explicit !== true) return path.resolve(String(explicit));
  if (process.env.UV_CACHE_DIR) return path.resolve(process.env.UV_CACHE_DIR);
  try {
    const r = spawnSync('uv', ['cache', 'dir'], { encoding: 'utf8', windowsHide: true, shell: process.platform === 'win32' });
    if (r.status === 0 && r.stdout && r.stdout.trim()) {
      const lines = r.stdout.trim().split(/\r?\n/).filter(Boolean);
      const last = lines[lines.length - 1];
      if (last) return path.resolve(last.trim());
    }
  } catch (_) { /* uv 未装时走默认路径 */ }
  return path.join(os.homedir(), '.cache', 'uv');
}

/**
 * 由跨卷链接推断安全缓存根。
 * 典型布局：<缓存根>\archive-v0 → D:\C盘迁移\uv_cache_archive-v0，
 * 用户意图显然是把缓存放 D 盘，故取目标的父目录作为新缓存根。
 */
function suggestSafeDir(offenders, fallback) {
  if (!offenders.length) return fallback;
  const target = offenders[0].target;
  const parent = path.dirname(target);
  const base = path.basename(parent).toLowerCase();
  if (base.includes('uv') || base.includes('cache')) return parent;
  return path.join(parent, 'uv_cache');
}

/** 核心检测：返回 { cacheDir, volume, exists, offenders, risk, safeDir }。 */
function inspect(explicit) {
  const cacheDir = resolveCacheDir(explicit);
  const volume = volumeOf(cacheDir);
  const exists = fs.existsSync(cacheDir);
  const offenders = [];

  if (exists) {
    let entries = [];
    try { entries = fs.readdirSync(cacheDir, { withFileTypes: true }); } catch (_) { entries = []; }
    for (const ent of entries) {
      // Node 在 Windows 上把 junction 与 symlink 都识别为 symbolic link。
      if (!ent.isSymbolicLink()) continue;
      const linkPath = path.join(cacheDir, ent.name);
      let target = '';
      try { target = fs.readlinkSync(linkPath); } catch (_) { continue; }
      const absTarget = path.isAbsolute(target) ? target : path.resolve(path.dirname(linkPath), target);
      const targetVolume = volumeOf(absTarget);
      if (targetVolume && targetVolume !== volume) {
        offenders.push({ linkPath, target: absTarget, targetVolume });
      }
    }
  }

  return {
    cacheDir,
    volume,
    exists,
    offenders,
    risk: offenders.length > 0,
    safeDir: suggestSafeDir(offenders, cacheDir)
  };
}

function main() {
  const argv = process.argv.slice(2);
  let explicit = null, asJson = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--cache-dir') explicit = argv[++i];
    else if (argv[i] === '--json') asJson = true;
    else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('用法: node check_uv_cache.js [--cache-dir <path>] [--json]\n退出码: 0 无风险 / 2 发现跨盘链接');
      process.exit(0);
    }
  }

  const r = inspect(explicit);
  if (asJson) {
    console.log(JSON.stringify(r, null, 2));
  } else {
    console.log('🔍 uv 缓存跨盘检测');
    console.log(`   缓存根: ${r.cacheDir} (卷 ${r.volume})`);
    if (!r.exists) {
      console.log('   ℹ️ 缓存目录尚不存在（首次安装），暂无跨盘风险');
    } else if (!r.risk) {
      console.log('   ✅ 未发现跨盘链接');
    } else {
      console.log(`   ⚠️ 发现 ${r.offenders.length} 处跨盘链接:`);
      r.offenders.forEach(o => console.log(`      ${o.linkPath} → ${o.target} (卷 ${o.targetVolume})`));
      console.log(`   ✅ 建议 UV_CACHE_DIR: ${r.safeDir}`);
    }
  }
  process.exit(r.risk ? 2 : 0);
}

if (require.main === module) main();
module.exports = { inspect, volumeOf, resolveCacheDir, suggestSafeDir };
