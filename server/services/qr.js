import QRCode from '../vendor/qr/index.js'
import Level from '../vendor/qr/QRErrorCorrectLevel.js'
import {createHash,randomBytes} from 'node:crypto'
export const makeCode=()=>randomBytes(8).toString('hex').toUpperCase()
export const hashCode=code=>createHash('sha256').update(code.trim().toUpperCase()).digest('hex')
export function qrMatrix(value){const qr=new QRCode(-1,Level.M);qr.addData(value);qr.make();return qr.modules}
