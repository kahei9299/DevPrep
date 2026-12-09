## Approach

Use Floyd-Warshall-style transitive closure. Build a boolean reachability matrix: reach[i][j] = true if i is a prerequisite of j. For each query [u,v], return whether reach[u][v] is true. The judge expects "true"/"false" strings.

## Complexity Analysis

- **Time Complexity:** O(n³) for the transitive closure.
- **Space Complexity:** O(n²) for the reachability matrix.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
public:
    vector<string> checkIfPrerequisite(int numCourses, vector<vector<int>>& prerequisites, vector<vector<int>>& queries) {
        int n = numCourses;
        vector<vector<bool>> reach(n, vector<bool>(n, false));
        for (auto& p : prerequisites)
            reach[p[0]][p[1]] = true;
        for (int k = 0; k < n; k++)
            for (int i = 0; i < n; i++)
                for (int j = 0; j < n; j++)
                    if (reach[i][k] && reach[k][j])
                        reach[i][j] = true;
        vector<string> res;
        for (auto& q : queries)
            res.push_back(reach[q[0]][q[1]] ? "true" : "false");
        return res;
    }
};
```

## Important Edge Cases

- No prerequisites — all queries return false.
- Transitive chain: a→b→c means a is prerequisite of c.
- Self-query [a,a] — false (a is not its own prerequisite unless there's a cycle, which is excluded).
