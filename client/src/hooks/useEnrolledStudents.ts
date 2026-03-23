import { useQuery } from '@tanstack/react-query';
import { studentApi } from '../api/students';
import { marksApi } from '../api/marks';

export function useEnrolledStudents(offeringId: string) {
  const normalise = (s: any) => ({
    id: String(s.id),
    reg: s.registrationNumber ?? s.reg ?? '',
    name: s.name ?? '',
  });

  return useQuery({
    queryKey: ['enrolled', offeringId],
    queryFn: async () => {
      try {
        const res = await (marksApi as any).getEnrolledStudents(offeringId);
        return res.data.students.map(normalise) as Array<{ id: string; reg: string; name: string }>;
      } catch {
        const res = await studentApi.getStudents({ limit: 100 });
        return res.data.data.map(normalise) as Array<{ id: string; reg: string; name: string }>;
      }
    },
    enabled: !!offeringId,
  });
}
