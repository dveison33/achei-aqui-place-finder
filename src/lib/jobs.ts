import {z} from 'zod';

export const JOB_DAYS=30;
export const jobSchema=z.object({id:z.string().min(1).max(40),cargo:z.string().trim().min(2).max(80),descricao:z.string().trim().min(5).max(600),salario:z.string().trim().max(60),criada:z.string().datetime(),
  // Só na vaga que o administrador publica em nome de outra empresa.
  empresa:z.string().trim().max(100).optional(),whatsapp:z.string().regex(/^\d{10,15}$/).optional()});
export type Job=z.infer<typeof jobSchema>;

export const parseJobs=(value:unknown):Job[]=>(Array.isArray(value)?value:[]).flatMap(v=>{const r=jobSchema.safeParse(v);return r.success?[r.data]:[];});
export const expiresAt=(job:Job)=>new Date(Date.parse(job.criada)+JOB_DAYS*86400000);
/** A vaga some sozinha depois de 30 dias. */
export const isActive=(job:Job,now=Date.now())=>expiresAt(job).getTime()>now&&Date.parse(job.criada)<=now+86400000;
