import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { studentApi } from '../api/students';
import { useToast } from '../components/ui/Toast';
import type { AddStudentPayload, GetStudentsQuery } from '../api/students';

export function useStudents(query: GetStudentsQuery) {
  return useQuery({
    queryKey: ['students', query],
    queryFn: () => studentApi.getStudents(query),
    staleTime: 30000,
  });
}

export function useAddStudent() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: AddStudentPayload) => studentApi.addStudent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      success('Student added successfully.');
    },
    onError: (err: any) => {
      error(err.response?.data?.message || 'Failed to add student.');
    }
  });
}

export function useBulkUploadStudents() {
  const queryClient = useQueryClient();
  const { success, error, toast } = useToast();

  return useMutation({
    mutationFn: (formData: FormData) => studentApi.bulkUpload(formData),
    onMutate: () => {
      toast('Uploading file...', 'info');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      success('Bulk upload completed.');
    },
    onError: (err: any) => {
      error(err.response?.data?.message || 'Failed to upload students.');
    }
  });
}
