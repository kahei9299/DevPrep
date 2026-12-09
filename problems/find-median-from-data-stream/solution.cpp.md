## Approach

Maintain two heaps: a max-heap for the lower half and a min-heap for the upper half. Balance them so the max-heap has at most one more element. The median is either the max-heap top (odd count) or the average of both tops (even count).

## Complexity Analysis

- **Time Complexity:** O(log n) per addNum, O(1) per findMedian.
- **Space Complexity:** O(n) for the two heaps.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <queue>
#include <cstdio>
using namespace std;

class MedianFinder {
    priority_queue<int> lo;
    priority_queue<int, vector<int>, greater<int>> hi;
public:
    MedianFinder() {}
    void addNum(int num) {
        lo.push(num);
        hi.push(lo.top()); lo.pop();
        if (hi.size() > lo.size()) { lo.push(hi.top()); hi.pop(); }
    }
    double findMedian() {
        if (lo.size() > hi.size()) return lo.top();
        return ((long long)lo.top() + hi.top()) / 2.0;
    }
};

class Solution {
public:
    vector<string> solve(vector<string>& operations, vector<vector<int>>& values) {
        vector<string> result;
        MedianFinder* mf = nullptr;
        for (int i = 0; i < (int)operations.size(); i++) {
            const auto& op = operations[i];
            if (op == "MedianFinder") {
                delete mf;
                mf = new MedianFinder();
                result.push_back("null");
            } else if (op == "addNum") {
                mf->addNum(values[i][0]);
                result.push_back("null");
            } else if (op == "findMedian") {
                double med = mf->findMedian();
                char buf[32];
                snprintf(buf, sizeof(buf), "%.1f", med);
                result.push_back(buf);
            }
        }
        delete mf;
        return result;
    }
};
```

## Important Edge Cases

- Single element added → median is that element.
- Two elements → average of both.
- Large stream with duplicates → heaps handle duplicates naturally.
