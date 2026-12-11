---
title: "Radar Installation：覆盖所有岛屿的最少雷达"
description: "把每个岛屿的可行雷达位置转成海岸线上的区间，再用贪心求最少覆盖点。"
date: "2026-12-11"
author: "ziyeluo"
tags: ["程序设计", "贪心", "区间覆盖"]
cover: "/images/posts/radar-installation/problem.jpg"
layout: "programming"
difficulty: "中等"
timeComplexity: "O(n log n)"
spaceComplexity: "O(n)"
problemUrl: "https://ac.nowcoder.com/acm/problem/50948"
---

## 一、题目与输入格式

海岸线是一条无限长的直线。我们把海岸线看作 $x$ 轴，海在 $x$ 轴上方，陆地在下方。每个小岛是海中的一个点；雷达只能安装在 $x$ 轴上，覆盖半径为 $d$。

求覆盖所有岛屿所需的最少雷达数量。

输入包含多组测试数据：

- 每组第一行是岛屿数量 $n$ 和雷达半径 $d$
- 接下来 $n$ 行是每个岛屿的坐标 $(x_i,y_i)$
- 每组数据之间可能有空行
- 输入以 `0 0` 结束

如果某组数据无解，输出 `-1`。

![雷达覆盖示意](/images/posts/radar-installation/problem.jpg)

### 样例

```text
输入：
3 2
1 2
-3 1
2 1

1 2
0 2

0 0

输出：
2
1
```

## 二、题意转化

雷达必须安装在海岸线，也就是 $x$ 轴上。对于海上的岛屿 $(x_i,y_i)$，设雷达安装位置为 $(p,0)$，覆盖半径为 $d$，则必须满足：

$$
(p-x_i)^2+y_i^2\le d^2
$$

化简得：

$$
|p-x_i|\le \sqrt{d^2-y_i^2}
$$

因此，能覆盖第 $i$ 个岛屿的雷达安装位置是海岸线上的一段区间：

$$
[x_i-\sqrt{d^2-y_i^2},\ x_i+\sqrt{d^2-y_i^2}]
$$

题目转化为：

> 给定若干条区间，在数轴上放置最少的点，使每条区间至少包含一个点。

如果某个岛屿满足 $y_i>d$，根号内为负数，说明任何雷达都无法覆盖它，直接输出 `-1`。

## 三、贪心策略

把每个岛屿转化成一个区间后，按照区间的左端点从小到大排序。

维护当前这一组区间的公共右边界 `currentRight`。对于下一个区间 `[left, right]`：

- 如果 `left > currentRight + EPS`，说明当前雷达无法覆盖这个新区间，必须增加一个雷达，并将新雷达放在这个区间的右端点。
- 否则，新区间与当前公共部分仍有交集，更新：

$$
\text{currentRight}=\min(\text{currentRight},\text{新区间右端点})
$$

一个雷达放在区间右端点时，能够尽可能覆盖后面所有左端点不小于当前位置的区间。

## 四、正确性说明

设排序后的区间为：

$$
[L_1,R_1],[L_2,R_2],\ldots,[L_n,R_n]
$$

当前一组区间公共部分的右边界为 `currentRight`。

若：

$$
L_i>\text{currentRight}
$$

则当前雷达无法覆盖第 $i$ 个区间。由于 `currentRight` 已经是当前组能够选择的最靠右的公共位置，不存在一个点能够同时覆盖当前组和新区间，因此必须新增雷达。

将新雷达放在 $R_i$ 是安全的。未来所有区间的左端点都不会小于 $L_i$，雷达向右移动不会使它对未来区间的覆盖能力变差。

因此，每当出现无法覆盖的区间时就新增雷达，且把新雷达放在当前区间的右端点，可以得到最少雷达数量。

## 五、复杂度

每个测试用例中：

- 构造区间：$O(n)$
- 排序：$O(n\log n)$
- 贪心扫描：$O(n)$

总时间复杂度：

$$
O(n\log n)
$$

额外空间复杂度：

$$
O(n)
$$

## 六、参考代码

```cpp
#include <bits/stdc++.h>
using namespace std;

using Interval = pair<long double, long double>;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, d;

    while (cin >> n >> d && !(n == 0 && d == 0)) {
        bool possible = (d >= 0);
        vector<Interval> intervals;
        intervals.reserve(n);

        for (int i = 0; i < n; ++i) {
            long long x, y;
            cin >> x >> y;

            if (!possible || y > d) {
                possible = false;
                continue;
            }

            long double delta =
                static_cast<long double>(d) * d -
                static_cast<long double>(y) * y;

            long double offset = sqrtl(delta);

            intervals.push_back({
                static_cast<long double>(x) - offset,
                static_cast<long double>(x) + offset
            });
        }

        if (!possible) {
            cout << -1 << '\n';
            continue;
        }

        sort(intervals.begin(), intervals.end());

        const long double EPS = 1e-12L;

        int answer = 1;
        long double currentRight = intervals[0].second;

        for (int i = 1; i < n; ++i) {
            if (intervals[i].first > currentRight + EPS) {
                ++answer;
                currentRight = intervals[i].second;
            } else {
                currentRight = min(currentRight, intervals[i].second);
            }
        }

        cout << answer << '\n';
    }

    return 0;
}
```

## 七、易错点

### 1. 按岛屿的 $x$ 坐标排序

正确做法是按每个岛屿转换后的区间左端点排序。区间长度与 $y_i$ 有关，直接按岛屿横坐标排序不一定能得到正确的区间顺序。

### 2. 忘记处理无解情况

当 $y_i>d$ 时，应输出 `-1`。仍要把当前测试用例的输入全部读完，避免影响下一组数据。

### 3. 没有维护公共交集

新区间能够被当前雷达覆盖时，必须更新当前公共右边界：

```cpp
currentRight = min(currentRight, intervals[i].second);
```

### 4. 浮点误差

两个理论上相接的区间可能因计算误差被判断为不相交。建议使用 `long double`，并在比较时加入较小的 `EPS`。
