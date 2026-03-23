async function main() {
  try {
    // 1. Login to get token
    const loginRes = await fetch("http://localhost:4000/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: "superadmin@spars.local",
        password: "SuperAdmin@1234",
      }),
    });
    const loginData = await loginRes.json();
    if (!loginData.success) throw new Error("Login failed");
    
    const token = loginData.data.accessToken;
    console.log("Logged in:", token.substring(0, 20) + "...");

    // 2. Fetch subjects and branches to get valid IDs
    const headers = { Authorization: `Bearer ${token}` };
    const [subRes, branchRes] = await Promise.all([
      fetch("http://localhost:4000/api/v1/subjects", { headers }),
      fetch("http://localhost:4000/api/v1/branches", { headers }),
    ]);

    const subData = await subRes.json();
    const branchData = await branchRes.json();

    const subjects = subData.data;
    const branches = branchData.data;
    
    if (subjects.length === 0 || branches.length === 0) {
      console.log("No subjects or branches found");
      return;
    }

    const subjectId = subjects[0].id;
    const branchId = branches[0].id;

    console.log("Using Subject:", subjects[0].code, subjectId);
    console.log("Using Branch:", branches[0].code, branchId);

    // 3. Make the failing POST request
    const payload = {
      subjectId,
      branchId,
      semesterNumber: 1,
      academicYear: "2024-25"
    };
    console.log("Sending payload:", payload);

    const res = await fetch("http://localhost:4000/api/v1/offerings", {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    
    const finalData = await res.json();
    if (!res.ok) {
      console.error("Status:", res.status);
      console.error("Data:", JSON.stringify(finalData, null, 2));
    } else {
      console.log("Success:", finalData);
    }

  } catch (error: any) {
    console.error("Error occurred!", error.message);
  }
}

main().catch(console.error);
