## Approach

Maintain a min-heap of size k. The top of the heap is always the k-th largest element. For each addition, push to the heap and pop if size exceeds k. The Cojudge wrapper initializes the stream and processes all additions, returning results.

## Complexity Analysis

- **Time Complexity:** O((n + m) log k), where n is initial array size and m is number of additions.
- **Space Complexity:** O(k) for the heap.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> kthLargestStream(int k, vector<int>& nums, vector<int>& additions) {
        priority_queue<int, vector<int>, greater<int>> minH;
        for (int x : nums) {
            minH.push(x);
            if ((int)minH.size() > k) minH.pop();
        }
        vector<int> result;
        for (int x : additions) {
            minH.push(x);
            if ((int)minH.size() > k) minH.pop();
            result.push_back(minH.top());
        }
        return result;
    }
};
```

## Important Edge Cases

- Initial array has fewer than k elements → heap grows until size k during additions.
- All additions are smaller than current k-th largest → top unchanged.
- k = 1 → track the global maximum.
