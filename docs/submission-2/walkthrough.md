

## Interactive Figma Prototype Links 

> *All flows open publicly without sign-in. Use the left Figma prototype sidebar or click any direct flow entry point below:*

| # | Flow Name | Direct Clickable Prototype Link | Interactive Capabilities & What Reviewers Can Test |
| :--- | :--- | :--- | :--- |
| **1** | **DentFlow AI - Full Consultation Flow** *(Start Here)* | https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=0-1&p=f&t=nfBvBCRm93X2M0Xk-0&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=46%3A4&show-proto-sidebar=1 | Starts at **Screen 0** (passwordless operatory chair dropdown & Dentist/Receptionist role toggle) and runs the full end-to-end journey (`Screen 0 → Queue → Voice Charting → LKR Quote → Bilingual Handout → Follow-Up Tracker`). |
| **2** | **Queue & Walk-In Registration** | https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=0-1&p=f&t=nfBvBCRm93X2M0Xk-0&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=44%3A2&show-proto-sidebar=1 | Filter patients by status (`All Patients`, `In Chair`, `Waiting`, `Completed`), inspect active patient *Kasun Perera*, or open the **`+ Quick Walk-In`** modal to register a walk-in patient (`Dineth Silva`) with preferred handout language. |
| **3** | **Live Voice-to-FDI Charting** | https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=0-1&p=f&t=nfBvBCRm93X2M0Xk-0&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=143%3A70&show-proto-sidebar=1 | Trigger hands-free voice dictation (`Play Sample Voice Note` / mic button) from **Screen 2A → 2B → 2C**, watch findings map onto the 32-tooth FDI odontogram (`11–48`) with live LKR totals, and test the **Low-Confidence error-recovery banner** (`Re-speak` or manual tooth override). |
| **4** | **Itemized LKR Quote & Staging** | https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=0-1&p=f&t=EJNDL9pz3fjlNWG3-0&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=150%3A61&show-proto-sidebar=1 | Tap **Tooth 16** to view its itemized cost popover (`LKR 42,000`), adjust visit stages via dropdowns, toggle the **Pay-per-visit installment split** (`Visit 1 / 2 / 3`), test procedure deletion with the reversible **`Undo` toast**, and approve to generate a Patient Pass. |
| **5** | **Bilingual PDF & Mobile WhatsApp** | https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=0-1&p=f&t=nfBvBCRm93X2M0Xk-0&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=132%3A130&show-proto-sidebar=1 | Switch languages (`English`, `සිංහල + English`, `தமிழ் + English`), trigger **`Print / Download PDF`** to see the saved A4 confirmation modal, or click **`Send via WhatsApp`** to preview the mobile phone view and download the offline PDF on mobile. |
| **6** | **Follow-Up & Retention Tracker** | https://www.figma.com/proto/8OloxEArHs2lDGe5cHKGu0/SparkX-26_TeamShadeX?node-id=0-1&p=f&t=nfBvBCRm93X2M0Xk-0&scaling=min-zoom&content-scaling=fixed&starting-point-node-id=41%3A336&show-proto-sidebar=1 | Filter multi-visit restorative plans (`All`, `Advised`, `Scheduled`, `Completed`), preview trilingual WhatsApp reminders (`English`, `සිංහල + English`, `தமிழ் + English`) in the reminder modal, send reminders, or loop back to the clinic queue / new consultation. |

---

## Step-by-Step Walkthrough Sequence
1. **Screen 0 (`Launch Clinic Session`):** Select operatory chair (`Perera Dental Care – Nugegoda, Chair 01`) and active role (`Dentist` vs. `Receptionist/Assistant`).
2. **Screen 1A–1D (`Clinic Queue & Patient Select`) + `+ Quick Walk-In` Modal:** Filter queue statuses (`All`, `In Chair`, `Waiting`, `Completed`) or register walk-in patient *Dineth Silva*.
3. **Screens 2A → 2B → 2C (`Hands-Free Voice-to-FDI Charting`):** Trigger sample voice note, view live NLP parsing onto the 32-tooth FDI chart (`LKR 53,000`), and test the low-confidence error-recovery banner (`Re-speak` or manual tooth tap).
4. **Screen 3 (`Review & Itemized Treatment Quote`):** Inspect the **Tooth 16 Popover** (`LKR 42,000`), toggle the **Pay-per-visit installment split**, test row deletion with **`Undo` toast**, and approve to generate the Patient Pass.
5. **Screen 4 (`Patient Visual Handout`):** Switch bilingual languages (`සිංහල + English` / `தமிழ் + English`), download the printable A4 PDF, and preview the **Mobile WhatsApp** patient view.
6. **Screen 5 (`Follow-Up & Retention Tracker`):** Filter multi-visit restorative plans and preview/send trilingual WhatsApp reminders.