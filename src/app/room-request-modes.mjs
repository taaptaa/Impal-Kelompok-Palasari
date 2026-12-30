/** @type {Record<'tuch' | 'btp' | 'damar' | 'gsg' | 'tult' | 'sport' | 'studentcenter' | 'tennis', readonly ('public' | 'student')[]>} */
export const roomRequestModes = {
  tuch: ['public'],
  btp: ['public'],
  damar: ['public', 'student'],
  gsg: ['public', 'student'],
  tult: ['public', 'student'],
  sport: ['public', 'student'],
  studentcenter: ['public', 'student'],
  tennis: ['public', 'student'],
};
