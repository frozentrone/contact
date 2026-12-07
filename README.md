# Contact Caller PWA v2.6.0

- Adds an Autosave interval selector with 1, 5 and 10 minute options.
- The selected interval is retained in local storage; the default is 1 minute.
- Timed autosave uploads pending IndexedDB queue entries only.
- Autosave performs no worksheet or log reads and makes no request when the queue is empty.
- Autosave does not overlap manual sync, workbook loading or another autosave run.
- Failed or delayed uploads remain safely queued locally for the next autosave or Sync now.
- Sync now still performs the full upload and remote-history refresh.
