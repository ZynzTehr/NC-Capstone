// src/content/shipped-register.ts
import { assistanceWorksheetRecord } from './records/assistance-worksheet.ts'
import { californiaRecord } from './records/california.ts'
import { calfreshLimitsRecord } from './records/calfresh-limits.ts'
import { cardGuideRecord } from './records/card-guide.ts'
import { creditDebtRecord } from './records/credit-debt.ts'
import { creditIdentityRecord } from './records/credit-identity.ts'
import { creditProtectRecord } from './records/credit-protect.ts'
import { creditReaderRecord } from './records/credit-reader.ts'
import { creditReportRecord } from './records/credit-report.ts'
import { creditSupportRecord } from './records/credit-support.ts'
import { hardshipTemplateRecord } from './records/hardship-template.ts'
import { humanHelpRecord } from './records/human-help.ts'
import { jpy8Record } from './records/jpy8.ts'
import { releasePayRecord } from './records/release-pay.ts'
import { somewhereElse } from './records/somewhere-else.ts'
import type { Register } from './types.ts'

/** The shipped list, in chooser order: California statewide CalFresh, Somewhere else, CalFresh limits, the five credit routes and credit reader, the hardship template, the release-card guide and its two examples, the static assistance worksheet, and vetted human-help directories. */
export const shippedRegister: Register = [
  californiaRecord,
  somewhereElse,
  calfreshLimitsRecord,
  creditReportRecord,
  creditDebtRecord,
  creditSupportRecord,
  creditIdentityRecord,
  creditProtectRecord,
  creditReaderRecord,
  hardshipTemplateRecord,
  cardGuideRecord,
  jpy8Record,
  releasePayRecord,
  assistanceWorksheetRecord,
  humanHelpRecord,
]
