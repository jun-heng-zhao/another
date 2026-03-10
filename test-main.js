// 测试脚本来运行 main.js 文件
import { execSync } from 'child_process';

console.log('Testing main.js file...');

try {
  // 运行 main.js 文件
  const output = execSync('node d:\\Zhao\\program\\StructureWord\\medical-record-system\\dist-electron\\main\\main.js', {
    encoding: 'utf8',
    timeout: 5000
  });
  console.log('Output:', output);
} catch (error) {
  console.error('Error:', error.message);
  console.error('Exit code:', error.status);
  console.error('Stderr:', error.stderr);
}
