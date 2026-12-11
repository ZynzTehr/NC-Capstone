// src/packages/content/shipped-register.ts
import { assistanceWorksheetRecord } from './records/assistance-worksheet.ts'
import { californiaRecord } from './records/california.ts'
import { calfreshLimitsRecord } from './records/calfresh-limits.ts'
import { cardGuideRecord } from './records/card-guide.ts'
import { californiaCounties } from './records/counties/index.ts'
import { creditDebtRecord } from './records/credit-debt.ts'
import { creditIdentityRecord } from './records/credit-identity.ts'
import { creditProtectRecord } from './records/credit-protect.ts'
import { creditReaderRecord } from './records/credit-reader.ts'
import { creditReportRecord } from './records/credit-report.ts'
import { creditSupportRecord } from './records/credit-support.ts'
import { hardshipTemplateRecord } from './records/hardship-template.ts'
import { jpy8Record } from './records/jpy8.ts'
import { releasePayRecord } from './records/release-pay.ts'
import { somewhereElse } from './records/somewhere-else.ts'
import { timingTemplateRecord } from './records/timing-template.ts'
import type { Register } from './types.ts'

/** The shipped list, in chooser order: the statewide record, the 58 counties in name order, Somewhere else, then the timing request wording, then the CalFresh limits, then the five credit routes and the credit reader (ticket 57), then the hardship template (ticket 19), then the release-card guide and its two examples (ticket 20), then the static assistance worksheet (ticket 21). */
export const shippedRegister: Register = [
  californiaRecord,
  ...californiaCounties,
  somewhereElse,
  timingTemplateRecord,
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
]
